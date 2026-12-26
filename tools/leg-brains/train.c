#include <mujoco/mujoco.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <math.h>
#include <time.h>
#define NA 10
#define FR 40
#define NH 4
#define NE 32
#define NS 64
#define T 128
#define H1 96
#define H2 64
#define MAXO 200
static unsigned long long rs; static double U(){rs^=rs<<13;rs^=rs>>7;rs^=rs<<17;return (rs>>11)*1.1102230246251565e-16;}
static double G(){return sqrt(-2*log(U()+1e-12))*cos(6.283185*U());}
typedef struct{int n[4];float*w[3],*b[3],*gw[3],*gb[3],*m[6],*v[6];float a[4][MAXO];}Net;
static void init(Net*N,int i,int o,double last){int n[4]={i,H1,H2,o};memcpy(N->n,n,sizeof n);for(int l=0;l<3;l++){int c=n[l],r=n[l+1];N->w[l]=malloc(4*c*r);N->b[l]=calloc(r,4);N->gw[l]=calloc(c*r,4);N->gb[l]=calloc(r,4);N->m[2*l]=calloc(c*r,4);N->v[2*l]=calloc(c*r,4);N->m[2*l+1]=calloc(r,4);N->v[2*l+1]=calloc(r,4);double s=(l==2?last:1.)/sqrt(c);for(int k=0;k<c*r;k++)N->w[l][k]=G()*s;}}
static float*fwd(Net*N,const float*x){memcpy(N->a[0],x,4*N->n[0]);for(int l=0;l<3;l++){int c=N->n[l],r=N->n[l+1];for(int i=0;i<r;i++){float s=N->b[l][i];const float*w=N->w[l]+i*c,*a=N->a[l];for(int j=0;j<c;j++)s+=w[j]*a[j];N->a[l+1][i]=l<2?tanhf(s):s;}}return N->a[3];}
static void bwd(Net*N,float*g){float d[MAXO],e[MAXO];memcpy(d,g,4*N->n[3]);for(int l=2;l>=0;l--){int c=N->n[l],r=N->n[l+1];if(l<2)for(int i=0;i<r;i++)d[i]*=1-N->a[l+1][i]*N->a[l+1][i];memset(e,0,4*c);for(int i=0;i<r;i++){float q=d[i];N->gb[l][i]+=q;float*gw=N->gw[l]+i*c,*w=N->w[l]+i*c,*a=N->a[l];for(int j=0;j<c;j++){gw[j]+=q*a[j];e[j]+=q*w[j];}}memcpy(d,e,4*c);}}
static double gn(Net*N){double s=0;for(int l=0;l<3;l++){int c=N->n[l]*N->n[l+1];for(int k=0;k<c;k++)s+=N->gw[l][k]*N->gw[l][k];}return sqrt(s);}
static void adam1(float*p,float*g,float*m,float*v,int n,float lr,float sc,int t){float c1=1-powf(.9,t),c2=1-powf(.999,t);for(int k=0;k<n;k++){float q=g[k]*sc;g[k]=0;m[k]=.9f*m[k]+.1f*q;v[k]=.999f*v[k]+.001f*q*q;p[k]-=lr*(m[k]/c1)/(sqrtf(v[k]/c2)+1e-6f);}}
static void step(Net*N,float lr,int bs,int t){double g=gn(N)/bs;float sc=(g>.5?.5/g:1.)/bs;for(int l=0;l<3;l++){adam1(N->w[l],N->gw[l],N->m[2*l],N->v[2*l],N->n[l]*N->n[l+1],lr,sc,t);adam1(N->b[l],N->gb[l],N->m[2*l+1],N->v[2*l+1],N->n[l+1],lr,sc,t);}}

typedef struct{mjData*d;float h[2][11][FR];float pa[2][NA];int t;double ph[24],fq[24],am[24],D,st[4],kr[4],ig[4],wz[2],wa[2],tp[2];int kt[4],it[4];double ka[4][3];}Env;
static mjModel*M;static int MODE,AG,NO,NC,EP;static const int lag[NH]={0,2,5,10};
static float K[NA]={.5,.3,.3,.6,.6,.6,.3,.6,.6,.6};static const int VW[2][NA]={{0,1,2,3,4,5,6,7,8,9},{10,11,16,17,18,19,12,13,14,15}};
static int jq[24],jv[24];static mjtNum g0[24],f0[24];
static void frame(Env*e,int w,float*f){mjData*d=e->d;for(int i=0;i<NA;i++){int a=VW[w][i];f[i]=d->qpos[jq[a]];f[10+i]=.1*d->qvel[jv[a]];f[20+i]=e->pa[w][i];}mjtNum*s=d->sensordata+10*w;for(int i=0;i<4;i++)f[30+i]=s[i]/300;for(int i=0;i<3;i++){double g=w&&i?-1:1;f[34+i]=g*s[4+i]/500;f[37+i]=g*s[7+i]/150;}for(int i=0;i<FR;i++){if(f[i]>5)f[i]=5;if(f[i]<-5)f[i]=-5;}}
static void obs(Env*e,int w,float*o,float*c){for(int k=0;k<NH;k++)memcpy(o+k*FR,e->h[w][lag[k]],4*FR);if(MODE==1)o[160]=w?-1:1;mjData*d=e->d;mjtNum*R=d->xmat+9;memcpy(c,e->h[w][0],4*FR);for(int i=0;i<3;i++){c[40+i]=R[6+i];c[43+i]=.2*d->qvel[3+i];c[47+i]=d->qvel[i];}c[46]=d->qpos[2];for(int i=0;i<NA;i++){int a=VW[!w][i];c[50+i]=d->qpos[jq[a]];c[60+i]=.1*d->qvel[jv[a]];}c[70]=w?-1:1;c[71]=R[0];c[72]=R[4];for(int i=0;i<4;i++)c[73+i]=e->st[i];c[77]=e->D;}
static void push(Env*e){for(int w=0;w<AG;w++){memmove(e->h[w][1],e->h[w][0],4*FR*10);frame(e,w,e->h[w][0]);}}
static double hard=-1;
static void reset(Env*e){mjData*d=e->d;mj_resetData(M,d);double D=e->D=hard>=0?hard:U();for(int i=7;i<M->nq;i++)d->qpos[i]+=.04*G();for(int i=0;i<M->nv;i++)d->qvel[i]=.05*G();d->qpos[2]=.985;memset(e->pa,0,sizeof e->pa);
 for(int i=0;i<24;i++){e->ph[i]=6.28*U();e->fq[i]=.4+(1+D)*U();e->am[i]=((i%10)<2?.12:.45)*(1+.5*D)*U();}
 for(int i=0;i<4;i++){e->st[i]=1.05-.55*D*U();e->kr[i]=i<2?.12*D*U():1.6*D*U()*(U()<.6);e->ig[i]=.7*D*U();e->kt[i]=e->it[i]=0;}
 for(int w=0;w<2;w++){e->wz[w]=U()<.2?0:.5+(1+4.2*D)*U();e->wa[w]=(.2+.75*D*U());e->tp[w]=-.5+1.*U();}
 if(MODE==1){for(int i=0;i<4;i++)e->st[i]=.8+.3*U();double p=U()<.5?.5*U():6.283*U();d->qpos[3]=cos(p/2);d->qpos[4]=0;d->qpos[5]=sin(p/2);d->qpos[6]=0;d->qvel[4]=1.5+2.5*U();d->qvel[0]=.3+1.2*U();if(p>.6)for(int i=0;i<20;i++)d->qpos[jq[i]]+=.35*G();mj_kinematics(M,d);double lo=9;for(int g=1;g<M->ngeom;g++){double z=d->geom_xpos[3*g+2]-M->geom_size[3*g]-(M->geom_type[g]==mjGEOM_CAPSULE?fabs(d->geom_xmat[9*g+8])*M->geom_size[3*g+1]:0);if(z<lo)lo=z;}d->qpos[2]-=lo-.005;}
 e->t=0;mj_forward(M,d);for(int w=0;w<AG;w++){frame(e,w,e->h[w][0]);for(int k=1;k<11;k++)memcpy(e->h[w][k],e->h[w][0],4*FR);}}
static int act(Env*e,const float*a,float*r){mjData*d=e->d;double da=0,tt=e->t*.02;for(int w=0;w<AG;w++)for(int i=0;i<NA;i++){float u=a[w*NA+i];if(u>2)u=2;if(u<-2)u=-2;da+=(u-e->pa[w][i])*(u-e->pa[w][i]);e->pa[w][i]=u;int leg=i<2?-1:(i-2)/4+2*w;if(leg>=0&&e->it[leg]>0)continue;d->ctrl[VW[w][i]]=K[i]*u;}
 if(AG==1)for(int i=0;i<NA;i++)d->ctrl[10+i]=e->am[i]*sin(6.283*e->fq[i]*tt+e->ph[i])*(tt<.5?tt*2:1);
 if(MODE==0)for(int l=0;l<4;l++){if(e->it[l]>0)e->it[l]--;else if(U()<e->ig[l]*.02)e->it[l]=4+U()*12;if(e->kt[l]>0)e->kt[l]--;else if(tt>.5&&U()<e->kr[l]*.02){e->kt[l]=5+U()*9;e->ka[l][0]=-1.3+1.9*U();e->ka[l][1]=1.3*U();e->ka[l][2]=.6*G();}if(e->kt[l]>0){int b=2+4*l+(l>1?2:0);d->ctrl[b+1]=e->ka[l][0];d->ctrl[b+2]=e->ka[l][1];d->ctrl[b+3]=e->ka[l][2];}}
 for(int w=0;w<2;w++){d->ctrl[20+2*w]=e->tp[w];}
 for(int i=0;i<20;i++){int q=i%10;int l=q<2?-1:(q-2)/4+2*(i/10);double s=l<0?.5*(e->st[2*(i/10)]+e->st[2*(i/10)+1]):e->st[l];M->actuator_gainprm[mjNGAIN*i]=g0[i]*s;M->actuator_biasprm[mjNBIAS*i+1]=-g0[i]*s;M->actuator_forcerange[2*i]=-f0[i]*s;M->actuator_forcerange[2*i+1]=f0[i]*s;}
 if(MODE==0&&U()<.006){double m=.55*e->D*U(),q=6.283*U();d->qvel[0]+=m*cos(q);d->qvel[1]+=m*sin(q);}
 for(int k=0;k<5;k++){for(int w=0;w<2;w++)d->ctrl[21+2*w]=e->wa[w]*sin(6.283*e->wz[w]*d->time+w);mj_step(M,d);}
 e->t++;push(e);mjtNum*R=d->xmat+9;double up=R[8],z=d->qpos[2],v=d->qvel[0]*d->qvel[0]+d->qvel[1]*d->qvel[1],w=0,q=0;for(int i=3;i<6;i++)w+=d->qvel[i]*d->qvel[i];for(int i=0;i<10*AG;i++)q+=d->actuator_force[i]*d->actuator_force[i];
 if(MODE==1){double wy=R[3]*d->qvel[3]+R[4]*d->qvel[4]+R[5]*d->qvel[5];double y=fabs(R[4]);double g=wy>5.5?5.5:wy<-2?-2:wy;double vx=d->qvel[0];vx=vx>2?2:vx<-1?-1:vx;*r=(.4*g+.3*vx)*y*y-.3*d->qvel[1]*d->qvel[1]*.3-.5*(1-y)-.006*da-4e-7*q;if(!isfinite(*r))*r=0;return y<.35||!isfinite(z);}
 double jd=0;for(int i=0;i<10;i++){double x=d->qpos[jq[i]];jd+=(i%4==2&&i>1||i==1?3:1)*x*x;}
 *r=.4+.8*exp(-(1-up)*12)+.5*exp(-pow((z-.95)/.12,2))+.5*exp(-v*3)-.02*w-.015*da-1.0e-6*q-.05*jd; if(!isfinite(*r))*r=0;return z<.62||up<.4||!isfinite(z);}
static Env E[NE];static float*O,*C,*A,*LP,*R,*V,*AD,*RT;static char*DN;static FILE*DF;static int SEED=777;
static void loadn(Net*N,const char*f){FILE*p=fopen(f,"rb");for(int l=0;l<3;l++){if(fread(N->w[l],4,N->n[l]*N->n[l+1],p)<1)exit(2);if(fread(N->b[l],4,N->n[l+1],p)<1)exit(2);}fclose(p);}
static double evalp(Net*pi,int n,int zero,double*all){double s=0,turn=0;int full=0;static Env ev;ev.d=mj_makeData(M);unsigned long long sv=rs;rs=SEED*7919LL+1;for(int k=0;k<n;k++){reset(&ev);float o[MAXO],c[MAXO],a[2*NA]={0},r;int t=0;for(;t<EP;t++){for(int w=0;w<AG;w++){obs(&ev,w,o,c);if(!zero)memcpy(a+w*NA,fwd(pi,o),4*NA);}int dd=act(&ev,a,&r);mjtNum*R=ev.d->xmat+9;turn+=.02*(R[3]*ev.d->qvel[3]+R[4]*ev.d->qvel[4]+R[5]*ev.d->qvel[5])/6.283;if(DF&&k==0&&t%5==4)fwrite(ev.d->qpos,8,M->nq,DF);if(dd)break;}s+=t*.02;full+=t>=EP;}rs=sv;mj_deleteData(ev.d);*all=(double)full/n;return MODE==1?turn/n:s/n;}
int main(int c_,char**v_){MODE=atoi(v_[1]);AG=MODE==1?2:1;EP=MODE==1?250:500;double lim=atof(v_[2]);rs=12345+atoi(v_[3]);const char*ini=c_>4?v_[4]:"-";const char*out=c_>5?v_[5]:"out.bin";char er[500];M=mj_loadXML("m.xml",0,er,500);if(!M){puts(er);return 1;}for(int i=0;i<24;i++){int j=M->actuator_trnid[2*i];jq[i]=M->jnt_qposadr[j];jv[i]=M->jnt_dofadr[j];g0[i]=M->actuator_gainprm[mjNGAIN*i];f0[i]=M->actuator_forcerange[2*i+1];}
 NO=NH*FR+(MODE==1);NC=78;Net pi,vf;init(&pi,NO,NA,.01);init(&vf,NC,1,1);float ls[NA],gl[NA]={0},ml[NA]={0},vl[NA]={0};for(int i=0;i<NA;i++)ls[i]=MODE==1?-.6:-.9;if(ini[0]!='-'){loadn(&pi,ini);for(int i=0;i<NA;i++)ls[i]=-1.6;}double al;
 if(c_>6){SEED=atoi(v_[6]);hard=atof(v_[7]);DF=c_>8?fopen(v_[8],"wb"):0;double m=evalp(&pi,200,ini[0]=='-',&al);printf("%s hard %.2f: %.2f %s, finished %.1f%%\n",ini,hard,m,MODE==1?"turns":"s standing",al*100);return 0;}
 int SS=NE*AG,B=SS*T;O=malloc(4L*B*NO);C=malloc(4L*B*NC);A=malloc(4L*B*NA);LP=malloc(4*B);R=malloc(4*B);V=malloc(4*B);AD=malloc(4*B);RT=malloc(4*B);DN=malloc(B);int*ix=malloc(4*B);
 for(int e=0;e<NE;e++){E[e].d=mj_makeData(M);reset(&E[e]);}struct timespec t0,t1;clock_gettime(CLOCK_MONOTONIC,&t0);long tot=0;int ad=0;double best=-9;
 for(int it=0;;it++){for(int t=0;t<T;t++)for(int e=0;e<NE;e++){float aa[2*NA],r;for(int w=0;w<AG;w++){int k=t*SS+e*AG+w;obs(&E[e],w,O+(long)k*NO,C+(long)k*NC);float*mu=fwd(&pi,O+(long)k*NO);float lp=0;for(int i=0;i<NA;i++){float n=G();A[k*NA+i]=aa[w*NA+i]=mu[i]+expf(ls[i])*n;lp+=-.5f*n*n-ls[i];}LP[k]=lp;V[k]=fwd(&vf,C+(long)k*NC)[0];}
   int dn=act(&E[e],aa,&r),to=!dn&&E[e].t>=EP;for(int w=0;w<AG;w++){int k=t*SS+e*AG+w;R[k]=.1f*r;DN[k]=dn||to;if(to){float o[MAXO],c[MAXO];obs(&E[e],w,o,c);R[k]+=.99f*fwd(&vf,c)[0];}}if(dn||to)reset(&E[e]);}
  for(int s=0;s<SS;s++){float o[MAXO],c[MAXO];obs(&E[s/AG],s%AG,o,c);float nv=fwd(&vf,c)[0],g=0;for(int t=T-1;t>=0;t--){int k=t*SS+s;float nd=1-DN[k],dl=R[k]+.99f*nv*nd-V[k];g=dl+.99f*.95f*nd*g;AD[k]=g;RT[k]=g+V[k];nv=V[k];}}
  tot+=B;double m=0,s=0;for(int k=0;k<B;k++)m+=AD[k];m/=B;for(int k=0;k<B;k++)s+=(AD[k]-m)*(AD[k]-m);s=sqrt(s/B)+1e-6;for(int k=0;k<B;k++){AD[k]=(AD[k]-m)/s;ix[k]=k;}
  static float lr=3e-4;int warm=ini[0]!='-'&&it<8;for(int ep=0;ep<5;ep++){for(int k=B-1;k>0;k--){int j=U()*(k+1),q=ix[k];ix[k]=ix[j];ix[j]=q;}double kl=0;int MB=512*AG;for(int b=0;b<B;b+=MB){for(int q=b;q<b+MB;q++){int k=ix[q];if(!warm){float*mu=fwd(&pi,O+(long)k*NO),lp=0,n[NA];for(int i=0;i<NA;i++){n[i]=(A[k*NA+i]-mu[i])*expf(-ls[i]);lp+=-.5f*n[i]*n[i]-ls[i];}float ra=expf(lp-LP[k]);kl+=LP[k]-lp;int clip=(AD[k]>0&&ra>1.2f)||(AD[k]<0&&ra<.8f);float g[NA];for(int i=0;i<NA;i++){float q1=clip?0:-AD[k]*ra;g[i]=q1*n[i]*expf(-ls[i]);gl[i]+=q1*(n[i]*n[i]-1)-.002f;}bwd(&pi,g);}float gv=fwd(&vf,C+(long)k*NC)[0]-RT[k];bwd(&vf,&gv);}ad++;if(!warm){step(&pi,lr,MB,ad);adam1(ls,gl,ml,vl,NA,lr,1./MB,ad);}step(&vf,1e-3,MB,ad);}kl/=B;if(kl>.03){lr*=.7f;if(lr<5e-5)lr=5e-5;break;}else if(kl<.008&&lr<8e-4)lr*=1.1f;}
  clock_gettime(CLOCK_MONOTONIC,&t1);double el=t1.tv_sec-t0.tv_sec;if(it%40==39||el>lim){double z=evalp(&pi,60,0,&al);printf("%4.0fs tries %.2fM %s %.2f, finished %.0f%% (lr %.1e std %.2f)\n",el,tot/1e6,MODE==1?"turns":"stands",z,al*100,lr,exp(ls[3]));fflush(stdout);if(z>=best){best=z;FILE*p=fopen(out,"wb");for(int l=0;l<3;l++){fwrite(pi.w[l],4,pi.n[l]*pi.n[l+1],p);fwrite(pi.b[l],4,pi.n[l+1],p);}fclose(p);}}
  if(el>lim)break;}
 return 0;}
