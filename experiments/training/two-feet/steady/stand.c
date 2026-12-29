#include <mujoco/mujoco.h>
#include <omp.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <math.h>
#include <time.h>
#define NA 10
#define FR 48
#define NH 4
#define NE 96
#define T 128
#define H1 160
#define H2 96
#define MAXO 440
#define NT 2
#define EP 500
typedef unsigned long long u64; static double U(u64*s){*s^=*s<<13;*s^=*s>>7;*s^=*s<<17;return (*s>>11)*1.1102230246251565e-16;} static double G(u64*s){return sqrt(-2*log(U(s)+1e-12))*cos(6.283185*U(s));}
typedef struct{int n[4];float*w[3],*b[3],*m[6],*v[6];float*gw[NT][3],*gb[NT][3],*a[NT][4];}Net;
static void init(Net*N,int i,int o,double last,u64*s){int n[4]={i,H1,H2,o};memcpy(N->n,n,sizeof n);for(int l=0;l<3;l++){int c=n[l],r=n[l+1];N->w[l]=malloc(4*c*r);N->b[l]=calloc(r,4);for(int q=0;q<2;q++){N->m[2*l+q]=calloc(q?r:c*r,4);N->v[2*l+q]=calloc(q?r:c*r,4);}for(int t=0;t<NT;t++){N->gw[t][l]=calloc(c*r+32,4);N->gb[t][l]=calloc(r+32,4);}double k=(l==2?last:1.)/sqrt(c);for(int q=0;q<c*r;q++)N->w[l][q]=G(s)*k;}for(int t=0;t<NT;t++)for(int l=0;l<4;l++)N->a[t][l]=malloc(4*MAXO+128);}
static float*fwd(Net*N,const float*x,int t){float**a=N->a[t];memcpy(a[0],x,4*N->n[0]);for(int l=0;l<3;l++){int c=N->n[l],r=N->n[l+1];for(int i=0;i<r;i++){float s=N->b[l][i];const float*w=N->w[l]+i*c,*q=a[l];for(int j=0;j<c;j++)s+=w[j]*q[j];a[l+1][i]=l<2?tanhf(s):s;}}return a[3];}
static void bwd(Net*N,float*g,int t){float d[MAXO],e[MAXO];float**a=N->a[t];memcpy(d,g,4*N->n[3]);for(int l=2;l>=0;l--){int c=N->n[l],r=N->n[l+1];if(l<2)for(int i=0;i<r;i++)d[i]*=1-a[l+1][i]*a[l+1][i];memset(e,0,4*c);for(int i=0;i<r;i++){float q=d[i];N->gb[t][l][i]+=q;float*gw=N->gw[t][l]+i*c,*w=N->w[l]+i*c,*x=a[l];for(int j=0;j<c;j++){gw[j]+=q*x[j];e[j]+=q*w[j];}}memcpy(d,e,4*c);}}
static void adam(float*p,float*g,float*m,float*v,int n,float lr,float sc,int t){float c1=1-powf(.9,t),c2=1-powf(.999,t);for(int k=0;k<n;k++){float q=g[k]*sc;g[k]=0;m[k]=.9f*m[k]+.1f*q;v[k]=.999f*v[k]+.001f*q*q;p[k]-=lr*(m[k]/c1)/(sqrtf(v[k]/c2)+1e-6f);}}
static void stepn(Net*N,float lr,int bs,int t){double s=0;for(int l=0;l<3;l++){int c=N->n[l]*N->n[l+1];float*A=N->gw[0][l],*B=N->gw[1][l];for(int k=0;k<c;k++){A[k]+=B[k];B[k]=0;s+=A[k]*A[k];}for(int k=0;k<N->n[l+1];k++){N->gb[0][l][k]+=N->gb[1][l][k];N->gb[1][l][k]=0;}}double g=sqrt(s)/bs;float sc=(g>.5?.5/g:1.)/bs;for(int l=0;l<3;l++){adam(N->w[l],N->gw[0][l],N->m[2*l],N->v[2*l],N->n[l]*N->n[l+1],lr,sc,t);adam(N->b[l],N->gb[0][l],N->m[2*l+1],N->v[2*l+1],N->n[l+1],lr,sc,t);}}

#define NU 20
#define NO 411
#define NCAT 389
#define REC 1384
typedef struct{mjData*d;mjModel*m;float h[2][13][FR],pa[2][NA],fl[2][NA];int t,B,st,hold,low[2],air[2],last,lastt,end,alone,hist0;double g,V,hz[2],am[2],li[2],ph[2],px[2][2],lx[2],ly[2],pw,fr;
 // what the numbers of a try are made of
 int nstep,nhop,nfly,nfall;double slide,path,res[NU],yaw0;int real;u64 r;}Env;
static mjModel*M;static const int lag[NH]={0,2,5,12};
static const float UPK[NA]={.25,.13,.35,.5,1.1,.5,.35,.5,1.1,.5},DNK[NA]={.25,.13,.35,1.02,.17,.5,.35,1.02,.17,.5};
static const int VW[2][NA]={{0,1,2,3,4,5,6,7,8,9},{10,11,16,17,18,19,12,13,14,15}};static int jq[28],jv[28],BI[4],TI[4],PV[2],WB_,KNB[4],PADS[4][8],NP[4],TOE[4];static double SM=.5;
static double LO=2,HI=3.4,GU=.2,GD=.34,KICK=.4,LV=1,HOP=3,STEP=.4,FLY=1.2,RESC=1,MIXP=.5,OLD=0;static int EPN=500,BASE=0;
#define NST 40
typedef struct{double f[2],q[43],u[10],K[10][84],P[84][84];}Stance;static Stance ST_[NST];static int NS_=0;
static double*RECS[2];static int NREC[2],HOLD[2];
static Net pi,vf,cat;
static double kg0[28],kb0[28],kf0[56],fr0[400];
static void setm(Env*e,double pw,double fr){mjModel*m=e->m;e->pw=pw;e->fr=fr;for(int i=0;i<m->nu;i++){int t=0;for(int k=0;k<4;k++)t|=TI[k]==i;double P=t?1:pw;m->actuator_gainprm[mjNGAIN*i]=kg0[i]*P;m->actuator_biasprm[mjNBIAS*i+1]=kb0[i]*P;m->actuator_forcerange[2*i]=kf0[2*i]*P;m->actuator_forcerange[2*i+1]=kf0[2*i+1]*P;}for(int g=0;g<m->ngeom;g++)m->geom_friction[3*g]=fr0[g]*fr;}
static void frame(Env*e,int w,float*f){mjData*d=e->d;for(int i=0;i<NA;i++){int a=VW[w][i];f[i]=d->qpos[jq[a]];f[10+i]=.1*d->qvel[jv[a]];f[20+i]=e->pa[w][i];}mjtNum*s=d->sensordata+22*w;for(int i=0;i<4;i++)f[30+i]=s[i]/300;for(int i=0;i<3;i++){double g=w&&i?-1:1;f[34+i]=g*s[4+i]/500;f[37+i]=g*s[7+i]/150;}for(int i=0;i<8;i++)f[40+i]=(s[10+i]+(i<4?s[18+i]:0))/300;for(int i=0;i<FR;i++){if(f[i]>4)f[i]=4;if(f[i]<-4)f[i]=-4;}}
static void push(Env*e){for(int w=0;w<2;w++){memmove(e->h[w][1],e->h[w][0],4*FR*12);frame(e,w,e->h[w][0]);}}
static void where(mjData*d,int k,double*x,double*y,double*z){*x=*y=0;*z=9;for(int i=0;i<NP[k];i++){mjtNum*p=d->geom_xpos+3*PADS[k][i];*x+=p[0]/NP[k];*y+=p[1]/NP[k];if(p[2]<*z)*z=p[2];}*z-=.035;}
static double clampd(double x,double a,double b){return x<a?a:x>b?b:x;}
static void obs(Env*e,float*o){o[NO-1]=0;for(int k=0;k<NH;k++){memcpy(o+k*FR,e->h[0][lag[k]],4*FR);memcpy(o+(NH+k)*FR,e->h[1][lag[k]],4*FR);}int n=2*NH*FR;o[n++]=1;o[n++]=1;mjData*d=e->d;mjtNum*Q=d->xmat+9*PV[0],*R=d->xmat+9;o[n++]=Q[6];o[n++]=Q[7];o[n++]=Q[8];
 double y=atan2(R[3],R[0]),c=cos(y),s=sin(y);for(int i=0;i<3;i++)o[n++]=clampd(.5*d->qvel[3+i],-4,4);o[n++]=c*d->qvel[0]+s*d->qvel[1];o[n++]=-s*d->qvel[0]+c*d->qvel[1];o[n++]=clampd(d->qvel[2],-4,4);for(int i=0;i<3;i++)o[n++]=R[6+i];o[n++]=5*(d->qpos[2]-.9);o[n++]=e->g;o[n++]=e->hold;o[n++]=clampd(.3*e->V,-1,3);
 for(int k=0;k<2;k++){double x,yy,z;where(d,k,&x,&yy,&z);x-=d->qpos[0];yy-=d->qpos[1];o[n++]=4*(c*x+s*yy);o[n++]=4*(-s*x+c*yy);o[n++]=clampd(8*z,-1,4);}o[n++]=e->last<0?0:e->last?1:-1;o[n++]=exp(-(e->t-e->lastt)*.04);}
static void vobs(Env*e,float*o,float*c){memcpy(c,o,4*NO);int n=NO;c[n++]=e->pw;c[n++]=e->fr;c[n++]=e->t*.002;c[n++]=e->end*.002;mjData*d=e->d;for(int i=0;i<2;i++)c[n++]=5*(d->subtree_com[3+i]-d->qpos[i]);}
#define NC (NO+6)
static void teach(Env*e,double*lab){mjData*d=e->d;double*q=d->qpos+3,p[2][2]={{0}},hx=0,hy=0;int fo[2]={0,1};
 for(int w=0;w<2;w++)for(int i=0;i<4;i++){int g=PADS[fo[w]][i];double*X=d->geom_xpos+3*g;for(int k=0;k<2;k++)p[w][k]+=X[k]/4;double t=M->geom_bodyid[g]==TOE[fo[w]]?1:-1;hx+=t*X[0];hy+=t*X[1];}
 double y=atan2(hy,hx),c=cos(y),s=sin(y),mx=(p[0][0]+p[1][0])/2,my=(p[0][1]+p[1][1])/2,fx=c*(p[0][0]-p[1][0])+s*(p[0][1]-p[1][1]),fy=-s*(p[0][0]-p[1][0])+c*(p[0][1]-p[1][1]);
 double yq[4]={cos(y/2),0,0,-sin(y/2)},qq[4],b[84];mju_mulQuat(qq,yq,q);double X=d->qpos[0]-mx,Y=d->qpos[1]-my,vx=d->qvel[0],vy=d->qvel[1];b[0]=c*X+s*Y;b[1]=-s*X+c*Y;b[2]=d->qpos[2];b[42]=c*vx+s*vy;b[43]=-s*vx+c*vy;for(int i=2;i<6;i++)b[42+i]=d->qvel[i];for(int j=0;j<36;j++){b[6+j]=d->qpos[7+j];b[48+j]=d->qvel[6+j];}
 int bi=0;double od=1e9;for(int i=0;i<NS_;i++){double z=hypot(ST_[i].f[0]-fx,ST_[i].f[1]-fy);if(z<od){od=z;bi=i;}}if(e->st>=0&&hypot(ST_[e->st].f[0]-fx,ST_[e->st].f[1]-fy)<od+.05)bi=e->st;e->st=bi;Stance*S=ST_+bi;double in[4],df[4],dv[3];mju_negQuat(in,S->q+3);mju_mulQuat(df,in,qq);mju_quat2Vel(dv,df,1);for(int i=0;i<3;i++){b[i]-=S->q[i];b[3+i]=dv[i];}for(int i=0;i<36;i++)b[6+i]-=S->q[7+i];double best=0;for(int i=0;i<84;i++){double z=0;for(int k=0;k<84;k++)z+=S->P[i][k]*b[k];best+=b[i]*z;}
 for(int i=0;i<10;i++){double u=S->u[i];for(int k=0;k<84;k++)u-=S->K[i][k]*b[k];u/=u>0?UPK[i]:DNK[i];u=(u-SM*e->fl[0][i])/(1-SM);lab[i]=clampd(u,-2,2);}
 e->V=log(fmax(best,0)+1e-9);if(e->hold?e->V>HI:e->V<LO)e->hold=!e->hold;e->g+=clampd(e->hold-e->g,-GD,GU);}
static void drive(Env*e,const double*a){mjData*d=e->d;for(int w=0;w<2;w++)for(int i=0;i<NA;i++){double u=clampd(a[w*NA+i],-2,2);e->pa[w][i]=u;u=e->fl[w][i]=SM*e->fl[w][i]+(1-SM)*u;d->ctrl[VW[w][i]]=u*(u>0?UPK[i]:DNK[i]);}for(int w=0;w<2;w++){d->ctrl[BI[2*w]]=d->ctrl[10*w];d->ctrl[BI[2*w+1]]=d->ctrl[10*w+1];d->ctrl[TI[2*w]]=e->li[w];}
 for(int k=0;k<5;k++){for(int w=0;w<2;w++)d->ctrl[TI[2*w+1]]=e->am[w]*sin(6.283*e->hz[w]*d->time+e->ph[w]);mj_step(e->m,d);}}
static void reset(Env*e,int which){mjData*d=e->d;u64*r=&e->r;mj_resetData(e->m,d);int k=which>=0?0:U(r)<MIXP,n=NREC[k]-HOLD[k],i=which>=0?NREC[0]-HOLD[0]+which%HOLD[0]:(int)(U(r)*n);if(which>=100000){k=1;i=NREC[1]-HOLD[1]+which%HOLD[1];}double*p=RECS[k]+(long)i*REC;double pw=p[0],fr=p[1];if(which<0){pw=clampd(pw+.04*G(r),.75,1.2);fr=clampd(fr+.06*G(r),.5,1.6);if(U(r)<.12)fr=1.3+.3*U(r);}setm(e,pw,fr);
 p+=2;memcpy(d->qpos,p,43*8);p+=43;memcpy(d->qvel,p,42*8);p+=42;for(int w=0;w<2;w++)for(int j=0;j<10;j++)e->fl[w][j]=*p++;for(int w=0;w<2;w++)for(int j=0;j<10;j++)e->pa[w][j]=*p++;for(int w=0;w<2;w++)for(int l=0;l<13;l++)for(int j=0;j<FR;j++)e->h[w][l][j]=*p++;for(int w=0;w<2;w++){e->hz[w]=*p++;e->am[w]=*p++;e->li[w]=*p++;e->ph[w]=*p++;}d->time=*p;
 if(which<0){for(int j=0;j<42;j++)d->qvel[j]+=(j<6?.05:.1)*LV*G(r);if(U(r)<.5)for(int w=0;w<2;w++){e->hz[w]=.5+3*U(r);e->am[w]=.1+.5*U(r);}}
 e->t=0;e->end=EPN;e->st=-1;e->hold=1;e->g=1;e->V=0;e->last=-1;e->lastt=-99;e->nstep=e->nhop=e->nfly=0;e->slide=e->path=0;e->B=0;mj_forward(e->m,d);for(int f=0;f<2;f++){double z;where(d,f,&e->px[f][0],&e->px[f][1],&z);e->low[f]=z<.012;e->air[f]=0;e->lx[f]=e->px[f][0];e->ly[f]=e->px[f][1];}memset(e->res,0,sizeof e->res);}
static int act(Env*e,const float*ra,float*r,int th){mjData*d=e->d;double a[NU],R[NA];float x[NCAT];for(int k=0;k<NH;k++){memcpy(x+k*FR,e->h[0][lag[k]],4*FR);memcpy(x+(NH+k)*FR,e->h[1][lag[k]],4*FR);}x[384]=x[385]=1;mjtNum*Q=d->xmat+9*PV[0];x[386]=Q[6];x[387]=Q[7];x[388]=Q[8];float*c=fwd(&cat,x,th);
 double up=d->xmat[9+8],z=d->qpos[2];for(int i=0;i<10;i++){a[i]=clampd(c[i],-2,2);a[10+i]=.85*e->fl[1][i];}if(up>.8&&z>.7){teach(e,R);for(int i=0;i<10;i++)a[i]=e->g*R[i]+(1-e->g)*a[i];}else{e->hold=0;e->st=-1;e->V=9;e->g=fmax(0,e->g-GD);}
 double rs=0,dr=0,da=0;if(!BASE)for(int i=0;i<NU;i++){double u=clampd(ra[i],-1.5,1.5)*RESC;a[i]+=u;rs+=u*u;dr+=(u-e->res[i])*(u-e->res[i]);e->res[i]=u;}for(int i=0;i<NU;i++){double q=clampd(a[i],-2,2)-e->pa[i/10][i%10];da+=q*q;}
 drive(e,a);if(U(&e->r)<.004){double m=KICK*LV*U(&e->r),q=6.283*U(&e->r);d->qvel[0]+=m*cos(q);d->qvel[1]+=m*sin(q);}e->t++;mj_kinematics(e->m,d);double slide=0,cost=0,flat=0;int up2=0;
 for(int k=0;k<2;k++){double X,Y,Z;where(d,k,&X,&Y,&Z);int lo=Z<.012;if(lo&&e->low[k]){double v=hypot(X-e->px[k][0],Y-e->px[k][1])/.02;slide+=fmin(v,3);e->slide+=v*.02;}
  // the hop rule: a paw that comes down again while the other one hasn't stepped in between is a hop, whichever way it went (forward, back, left, right or on the spot)
  if(Z>.015){e->air[k]++;up2++;}else if(Z<.008){if(e->air[k]>=2){double L=hypot(X-e->lx[k],Y-e->ly[k]);e->nstep++;int hop=e->last==k&&e->t-e->lastt<60;e->nhop+=hop;cost+=hop?HOP:STEP+(L<.1?STEP:0);e->last=k;e->lastt=e->t;}e->air[k]=0;e->lx[k]=X;e->ly[k]=Y;}
  double all=0;for(int i=0;i<NP[k];i++)all+=d->geom_xpos[3*PADS[k][i]+2]-.035<.012;flat+=.5*all/NP[k];e->px[k][0]=X;e->px[k][1]=Y;e->low[k]=lo;}if(up2==2){e->nfly++;cost+=FLY;}      // both paws in the air
 push(e);z=d->qpos[2];up=d->xmat[9+8];double v=hypot(d->qvel[0],d->qvel[1]),w2=0,j2=0;e->path+=v*.02;for(int i=3;i<6;i++)w2+=d->qvel[i]*d->qvel[i];for(int i=0;i<20;i++){double q=d->qvel[jv[i]];j2+=q*q;}
 *r=1+.6*exp(-8*(1-up))+.5*exp(-4*v)+.4*flat+.6*e->g+.3*exp(-pow((z-.93)/.06,2))-.15*clampd(e->V-1,0,6)-.01*rs-.05*dr-.008*da-2e-4*fmin(j2,2000)-.01*fmin(w2,60)-1*slide-cost;if(!isfinite(*r)||!isfinite(z)){*r=0;return 1;}int dead=z<.5||up<.4;if(dead)*r-=30;return dead;}
static void saven(Net*N,const char*f,float*ls,int n){FILE*p=fopen(f,"wb");for(int l=0;l<3;l++){fwrite(N->w[l],4,N->n[l]*N->n[l+1],p);fwrite(N->b[l],4,N->n[l+1],p);}fwrite(ls,4,n,p);fclose(p);}
static void loadn(Net*N,const char*f,float*ls,int n){FILE*p=fopen(f,"rb");if(!p){printf("no %s\n",f);exit(3);}size_t k=0;for(int l=0;l<3;l++){k+=fread(N->w[l],4,N->n[l]*N->n[l+1],p);k+=fread(N->b[l],4,N->n[l+1],p);}k+=fread(ls,4,n,p);fclose(p);}
static void readrec(const char*f,int k,int hold){FILE*p=fopen(f,"rb");if(!p)exit(4);fseek(p,0,2);long n=ftell(p);rewind(p);RECS[k]=malloc(n);n=fread(RECS[k],1,n,p);NREC[k]=n/8/REC;HOLD[k]=hold;fclose(p);}
static Env TE[NT];static double XS,XH,XF,XL,XP,XG,XT;
static double test(int n,int set){int ok=0;double T_=0,a=0,b=0,c=0,s=0,p=0,g=0;double kk=KICK;KICK=0;
#pragma omp parallel for schedule(dynamic) num_threads(NT) reduction(+:ok,T_,a,b,c,s,p,g)
 for(int k=0;k<n;k++){int th=omp_get_thread_num();Env*e=TE+th;e->r=77777ULL*(k+1);for(int i=0;i<9;i++)U(&e->r);reset(e,k+(set?100000/HOLD[1]*HOLD[1]+HOLD[1]:0));float o[MAXO],r;int t=0;for(;t<EPN;t++){obs(e,o);float*mu=fwd(&pi,o,th);g+=e->g;if(act(e,mu,&r,th))break;}ok+=t>=EPN;T_+=t;a+=e->nstep;b+=e->nhop;c+=e->nfly;s+=e->slide;p+=e->path;}KICK=kk;
 double q=500/T_;XS=a*q;XH=b*q;XF=c*q*.02;XL=100*s*q;XP=100*p*q;XG=g/T_*100;XT=T_*.02/n;return (double)ok/n;}
static void rep(const char*w,int n,int set){double z=test(n,set);printf(" %s: stays %.0f%% (%.1fs) steps %.1f hops %.2f fly %.2fs slide %.0f wander %.0f hold %.0f%% |",w,z*100,XT,XS,XH,XF,XL,XP,XG);}
int main(int c_,char**v_){char er[500],*q;M=mj_loadXML("m.xml",0,er,500);if(!M){puts(er);return 1;}
#define EV(n,x) if((q=getenv(n)))x=atof(q);
 EV("KICK",KICK)EV("LV",LV)EV("HOP",HOP)EV("STEP",STEP)EV("FLY",FLY)EV("MIXP",MIXP)EV("EPN",EPN)EV("BASE",BASE)
 for(int g=0;g<M->ngeom;g++){fr0[g]=M->geom_friction[3*g];int b=M->geom_bodyid[g];if(!b)continue;const char*K[4]={"BL","BR","TL","TR"},*n=mj_id2name(M,mjOBJ_BODY,b);if(M->geom_type[g]==mjGEOM_SPHERE&&fabs(M->geom_size[3*g]-.035)<1e-9)for(int k=0;k<4;k++)if(n[0]==K[k][0]&&n[strlen(n)-1]==K[k][1])PADS[k][NP[k]++]=g;}
 PV[0]=mj_name2id(M,mjOBJ_BODY,"Bpelvis");PV[1]=mj_name2id(M,mjOBJ_BODY,"Tpelvis");{const char*W[4]={"BtoeL","BtoeR","TtoeL","TtoeR"},*b[4]={"BbellyP","BbellyR","TbellyP","TbellyR"},*t[4]={"BtailP","BtailY","TtailP","TtailY"};for(int i=0;i<4;i++){TOE[i]=mj_name2id(M,mjOBJ_BODY,W[i]);BI[i]=mj_name2id(M,mjOBJ_ACTUATOR,b[i]);TI[i]=mj_name2id(M,mjOBJ_ACTUATOR,t[i]);}}
 for(int i=0;i<28;i++){int j=M->actuator_trnid[2*i];jq[i]=M->jnt_qposadr[j];jv[i]=M->jnt_dofadr[j];kg0[i]=M->actuator_gainprm[mjNGAIN*i];kb0[i]=M->actuator_biasprm[mjNBIAS*i+1];kf0[2*i]=M->actuator_forcerange[2*i];kf0[2*i+1]=M->actuator_forcerange[2*i+1];}
 {FILE*p=fopen("stances.bin","rb");NS_=fread(ST_,sizeof(Stance),NST,p);fclose(p);}readrec("norm.bin",0,120);readrec("mix.bin",1,100);u64 rs=4242+atoi(v_[2]);for(int i=0;i<20;i++)U(&rs);float ls[NU],gl[NT][NU]={{0}},ml[NU]={0},vl[NU]={0},dum[NA];for(int i=0;i<NU;i++)ls[i]=-1.9;init(&cat,NCAT,NA,1,&rs);loadn(&cat,"catching.bin",dum,NA);init(&pi,NO,NU,.001,&rs);
 for(int i=0;i<NT;i++){TE[i].m=mj_copyModel(0,M);TE[i].d=mj_makeData(M);}
 if(!strcmp(v_[1],"test")){if(strcmp(v_[3],"none"))loadn(&pi,v_[3],ls,NU);rep("normal",120,0);rep("mixed",100,1);puts("");return 0;}
 if(!strcmp(v_[1],"dump")){loadn(&pi,v_[3],ls,NU);FILE*F=fopen(v_[4],"wb");int N=0;LV=1;
#pragma omp parallel for schedule(dynamic) num_threads(NT)
  for(int k=0;k<atoi(v_[5]);k++){int th=omp_get_thread_num();Env*e=TE+th;e->r=99991ULL*(k+7);for(int i=0;i<9;i++)U(&e->r);reset(e,-1);float o[MAXO],r;int L=100+U(&e->r)*300,t=0;for(;t<L;t++){obs(e,o);if(act(e,fwd(&pi,o,th),&r,th))break;}if(t<L)continue;double b[REC];int n=0;b[n++]=e->pw;b[n++]=e->fr;for(int i=0;i<43;i++)b[n++]=e->d->qpos[i];for(int i=0;i<42;i++)b[n++]=e->d->qvel[i];for(int w=0;w<2;w++)for(int j=0;j<10;j++)b[n++]=e->fl[w][j];for(int w=0;w<2;w++)for(int j=0;j<10;j++)b[n++]=e->pa[w][j];for(int w=0;w<2;w++)for(int l=0;l<13;l++)for(int j=0;j<FR;j++)b[n++]=e->h[w][l][j];for(int w=0;w<2;w++){b[n++]=e->hz[w];b[n++]=e->am[w];b[n++]=e->li[w];b[n++]=e->ph[w];}b[n++]=e->d->time;
#pragma omp critical
   {fwrite(b,8,REC,F);N++;}}fclose(F);printf("%d steady states\n",N);return 0;}
 double lim=atof(v_[1]);const char*tag=v_[3];if(c_>4)loadn(&pi,v_[4],ls,NU);static Env E[NE];for(int e=0;e<NE;e++){E[e].m=mj_copyModel(0,M);E[e].d=mj_makeData(M);E[e].r=1234567ULL*(e+3)+rs;for(int i=0;i<9;i++)U(&E[e].r);reset(E+e,-1);E[e].end=50+U(&E[e].r)*450;}init(&vf,NC,1,1,&rs);if(c_>5){float z;loadn(&vf,v_[5],&z,1);}
 int B=NE*T;float*O=malloc(4L*B*NO),*C=malloc(4L*B*NC),*A=malloc(4L*B*NU),*LP=malloc(4*B),*R=malloc(4*B),*V=malloc(4*B),*AD=malloc(4*B),*RT=malloc(4*B);char*DN=malloc(B);int*ix=malloc(4*B),adp=0,ad=0;struct timespec t0,t1;clock_gettime(CLOCK_MONOTONIC,&t0);double tot=0,best=-99,nexts=0;float lr=getenv("LR")?atof(getenv("LR")):2e-4;const float gam=.993f;int warm=c_>5?1:8;
 for(int it=0;;it++){
#pragma omp parallel for schedule(dynamic) num_threads(NT)
  for(int e=0;e<NE;e++){int th=omp_get_thread_num();for(int t=0;t<T;t++){float aa[NU],r;int k=t*NE+e;obs(E+e,O+(long)k*NO);vobs(E+e,O+(long)k*NO,C+(long)k*NC);float*mu=fwd(&pi,O+(long)k*NO,th);float lp=0;for(int i=0;i<NU;i++){float n=G(&E[e].r);A[k*NU+i]=aa[i]=mu[i]+expf(ls[i])*n;lp+=-.5f*n*n-ls[i];}LP[k]=lp;V[k]=fwd(&vf,C+(long)k*NC,th)[0];int dn=act(E+e,aa,&r,th),to=!dn&&E[e].t>=E[e].end;R[k]=.1f*r;DN[k]=dn||to;if(to){float o[MAXO],c[MAXO];obs(E+e,o);vobs(E+e,o,c);R[k]+=gam*fwd(&vf,c,th)[0];}if(dn||to)reset(E+e,-1);}
   {float o[MAXO],c[MAXO];obs(E+e,o);vobs(E+e,o,c);float nv=fwd(&vf,c,th)[0],g=0;for(int t=T-1;t>=0;t--){int k=t*NE+e;float nd=1-DN[k],dl=R[k]+gam*nv*nd-V[k];g=dl+gam*.95f*nd*g;AD[k]=g;RT[k]=g+V[k];nv=V[k];}}}
  tot+=B;double m=0,s=0,rw=0;for(int k=0;k<B;k++){m+=AD[k];rw+=R[k]*10;}m/=B;for(int k=0;k<B;k++)s+=(AD[k]-m)*(AD[k]-m);s=sqrt(s/B)+1e-6;for(int k=0;k<B;k++){AD[k]=(AD[k]-m)/s;ix[k]=k;}
  int MB=1536;double kls=0;for(int ep=0;ep<5;ep++){for(int k=B-1;k>0;k--){int j=U(&rs)*(k+1),z=ix[k];ix[k]=ix[j];ix[j]=z;}double kl=0;for(int b=0;b+MB<=B;b+=MB){
#pragma omp parallel for schedule(static) num_threads(NT) reduction(+:kl)
    for(int z=b;z<b+MB;z++){int th=omp_get_thread_num(),k=ix[z];if(it>=warm){float*mu=fwd(&pi,O+(long)k*NO,th),lp=0,n[NU];for(int i=0;i<NU;i++){n[i]=(A[k*NU+i]-mu[i])*expf(-ls[i]);lp+=-.5f*n[i]*n[i]-ls[i];}float ra=expf(lp-LP[k]);kl+=LP[k]-lp;int clip=(AD[k]>0&&ra>1.2f)||(AD[k]<0&&ra<.8f);float g[NU];for(int i=0;i<NU;i++){float q1=clip?0:-AD[k]*ra;g[i]=q1*n[i]*expf(-ls[i]);gl[th][i]+=q1*(n[i]*n[i]-1)-.001f;}bwd(&pi,g,th);}float gv=fwd(&vf,C+(long)k*NC,th)[0]-RT[k];bwd(&vf,&gv,th);}
    ad++;if(it>=warm){adp++;stepn(&pi,lr,MB,adp);for(int i=0;i<NU;i++){gl[0][i]+=gl[1][i];gl[1][i]=0;}adam(ls,gl[0],ml,vl,NU,lr,1./MB,adp);for(int i=0;i<NU;i++)ls[i]=clampd(ls[i],-3,-1.2);}stepn(&vf,1e-3,MB,ad);}kl/=B;kls=kl;if(kl>.02){lr=fmaxf(1e-5,lr*.7f);break;}}if(it>=warm&&kls<.008)lr=fminf(5e-4,lr*1.15f);
  clock_gettime(CLOCK_MONOTONIC,&t1);double el=t1.tv_sec-t0.tv_sec;if(it==0||el>=nexts||el>lim){nexts=el+90;double z=test(120,0),h=XH,st=XS,z2=test(100,1);printf("%5.0fs %5.2fM | normal %3.0f%% steps %.1f hops %.2f | mixed %3.0f%% steps %.1f hops %.2f fly %.2f slide %.0f wander %.0f | reward %.2f lr %.0e spread %.2f\n",el,tot/1e6,z*100,st,h,z2*100,XS,XH,XF,XL,XP,rw/B,lr,exp(ls[3]));fflush(stdout);double sc=z+z2-.02*(h+XH)-.003*(st+XS);char f[80];sprintf(f,"%s-last.bin",tag);saven(&pi,f,ls,NU);sprintf(f,"%s-v.bin",tag);saven(&vf,f,ls,1);if(sc>best){best=sc;sprintf(f,"%s-best.bin",tag);saven(&pi,f,ls,NU);}}if(el>lim)break;}return 0;}
