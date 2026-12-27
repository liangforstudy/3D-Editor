// Getting up: two dogs, one brain each (the same one), fully cooperating. Blue wants to stand, yellow helps with his weight. Nothing lifts them.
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
#define NE 48
#define T 128
#define H1 160
#define H2 96
#define MAXO 420
#define NT 2
#define EP 400
typedef unsigned long long u64; static double U(u64*s){*s^=*s<<13;*s^=*s>>7;*s^=*s<<17;return (*s>>11)*1.1102230246251565e-16;} static double G(u64*s){return sqrt(-2*log(U(s)+1e-12))*cos(6.283185*U(s));}
typedef struct{int n[4];float*w[3],*b[3],*m[6],*v[6];float*gw[NT][3],*gb[NT][3],*a[NT][4];}Net;
static void init(Net*N,int i,int o,double last,u64*s){int n[4]={i,H1,H2,o};memcpy(N->n,n,sizeof n);for(int l=0;l<3;l++){int c=n[l],r=n[l+1];N->w[l]=malloc(4*c*r);N->b[l]=calloc(r,4);for(int q=0;q<2;q++){N->m[2*l+q]=calloc(q?r:c*r,4);N->v[2*l+q]=calloc(q?r:c*r,4);}for(int t=0;t<NT;t++){N->gw[t][l]=calloc(c*r+32,4);N->gb[t][l]=calloc(r+32,4);}double k=(l==2?last:1.)/sqrt(c);for(int q=0;q<c*r;q++)N->w[l][q]=G(s)*k;}for(int t=0;t<NT;t++)for(int l=0;l<4;l++)N->a[t][l]=malloc(4*MAXO+128);}
static float*fwd(Net*N,const float*x,int t){float**a=N->a[t];memcpy(a[0],x,4*N->n[0]);for(int l=0;l<3;l++){int c=N->n[l],r=N->n[l+1];for(int i=0;i<r;i++){float s=N->b[l][i];const float*w=N->w[l]+i*c,*q=a[l];for(int j=0;j<c;j++)s+=w[j]*q[j];a[l+1][i]=l<2?tanhf(s):s;}}return a[3];}
static void bwd(Net*N,float*g,int t){float d[MAXO],e[MAXO];float**a=N->a[t];memcpy(d,g,4*N->n[3]);for(int l=2;l>=0;l--){int c=N->n[l],r=N->n[l+1];if(l<2)for(int i=0;i<r;i++)d[i]*=1-a[l+1][i]*a[l+1][i];memset(e,0,4*c);for(int i=0;i<r;i++){float q=d[i];N->gb[t][l][i]+=q;float*gw=N->gw[t][l]+i*c,*w=N->w[l]+i*c,*x=a[l];for(int j=0;j<c;j++){gw[j]+=q*x[j];e[j]+=q*w[j];}}memcpy(d,e,4*c);}}
static void adam(float*p,float*g,float*m,float*v,int n,float lr,float sc,int t){float c1=1-powf(.9,t),c2=1-powf(.999,t);for(int k=0;k<n;k++){float q=g[k]*sc;g[k]=0;m[k]=.9f*m[k]+.1f*q;v[k]=.999f*v[k]+.001f*q*q;p[k]-=lr*(m[k]/c1)/(sqrtf(v[k]/c2)+1e-6f);}}
static void stepn(Net*N,float lr,int bs,int t){double s=0;for(int l=0;l<3;l++){int c=N->n[l]*N->n[l+1];float*A=N->gw[0][l],*B=N->gw[1][l];for(int k=0;k<c;k++){A[k]+=B[k];B[k]=0;s+=A[k]*A[k];}for(int k=0;k<N->n[l+1];k++){N->gb[0][l][k]+=N->gb[1][l][k];N->gb[1][l][k]=0;}}double g=sqrt(s)/bs;float sc=(g>.5?.5/g:1.)/bs;for(int l=0;l<3;l++){adam(N->w[l],N->gw[0][l],N->m[2*l],N->v[2*l],N->n[l]*N->n[l+1],lr,sc,t);adam(N->b[l],N->gb[0][l],N->m[2*l+1],N->v[2*l+1],N->n[l+1],lr,sc,t);}}
typedef struct{mjData*d;float h[2][13][FR],pa[2][NA],fl[2][NA];int t,kind,good;double mu,wz[2],wa[2],tp[2];u64 r;}Env;
static mjModel*M;static int NO=2*NH*FR+2,NC;static const int lag[NH]={0,2,5,12};
// How far each order can move a joint, up and down from standing straight: waist fold, waist lean, hip out, hip swing, knee, ankle.
static const float UPK[NA]={.25,.13,.35,.5,1.1,.5,.35,.5,1.1,.5},DNK[NA]={.25,.13,.35,1.02,.17,.5,.35,1.02,.17,.5};
static const int VW[2][NA]={{0,1,2,3,4,5,6,7,8,9},{10,11,16,17,18,19,12,13,14,15}};static int jq[28],jv[28],BI[4],TI[4];static double SM=.5;static float KA=1;
static void frame(Env*e,int w,float*f){mjData*d=e->d;for(int i=0;i<NA;i++){int a=VW[w][i];f[i]=d->qpos[jq[a]];f[10+i]=.1*d->qvel[jv[a]];f[20+i]=e->pa[w][i];}mjtNum*s=d->sensordata+22*w;for(int i=0;i<4;i++)f[30+i]=s[i]/300;for(int i=0;i<3;i++){double g=w&&i?-1:1;f[34+i]=g*s[4+i]/500;f[37+i]=g*s[7+i]/150;}for(int i=0;i<8;i++)f[40+i]=(s[10+i]+(i<4?s[18+i]:0))/300;for(int i=0;i<FR;i++){if(f[i]>4)f[i]=4;if(f[i]<-4)f[i]=-4;}}
static void obs(Env*e,int w,float*o,float*c){for(int k=0;k<NH;k++){memcpy(o+k*FR,e->h[w][lag[k]],4*FR);for(int i=0;i<FR;i++)o[(NH+k)*FR+i]=KA*e->h[!w][lag[k]][i];}o[2*NH*FR]=w?-1:1;o[2*NH*FR+1]=KA;
 mjData*d=e->d;mjtNum*R=d->xmat+9;int n=0;memcpy(c,e->h[w][0],4*FR);n=FR;memcpy(c+n,e->h[!w][0],4*FR);n+=FR;for(int i=0;i<9;i++)c[n++]=R[i];for(int i=0;i<3;i++){c[n++]=.2*(R[3*i]*d->qvel[3]+R[3*i+1]*d->qvel[4]+R[3*i+2]*d->qvel[5]);c[n++]=.5*d->qvel[i];}c[n++]=d->qpos[2];c[n++]=w?-1:1;for(int i=0;i<3;i++)c[n++]=d->subtree_com[3+i]-(i<2?d->qpos[i]:0);c[n++]=e->t*.0025;
 static const char*F[4]={"BfootL","BfootR","TfootL","TfootR"};static int id[4]={0};if(!id[0])for(int i=3;i>=0;i--)id[i]=mj_name2id(M,mjOBJ_BODY,F[i]);for(int i=0;i<4;i++)for(int k=0;k<3;k++)c[n++]=d->xpos[3*id[i]+k]-(k<2?d->qpos[k]:0);NC=n;}
static void push(Env*e){for(int w=0;w<2;w++){memmove(e->h[w][1],e->h[w][0],4*FR*12);frame(e,w,e->h[w][0]);}}
// The floor: grip 1 is what the body was built with. Each thread has its own copy of the body, set to this try's floor.
static mjModel*MT[NT];static double GRIP=0;static const double GLO=.25,GHI=1.6;
static mjModel*onfloor(Env*e){mjModel*m=MT[omp_get_thread_num()];double mu=e->mu>0?e->mu:1;for(int g=0;g<m->ngeom;g++)m->geom_friction[3*g]=M->geom_friction[3*g]*mu;return m;}
static void drive(Env*e,const float*a){mjData*d=e->d;mjModel*F=onfloor(e);for(int w=0;w<2;w++)for(int i=0;i<NA;i++){float u=a[w*NA+i];if(u>2)u=2;if(u<-2)u=-2;e->pa[w][i]=u;e->fl[w][i]=SM*e->fl[w][i]+(1-SM)*u;u=e->fl[w][i];d->ctrl[VW[w][i]]=u*(u>0?UPK[i]:DNK[i]);}for(int w=0;w<2;w++){d->ctrl[BI[2*w]]=d->ctrl[10*w];d->ctrl[BI[2*w+1]]=d->ctrl[10*w+1];d->ctrl[TI[2*w]]=e->tp[w];}for(int k=0;k<5;k++){for(int w=0;w<2;w++)d->ctrl[TI[2*w+1]]=e->wa[w]*sin(6.283*e->wz[w]*d->time+w);mj_step(F,d);}}
#define POOL 1200
static double*PQ,*PV;static int PK[POOL];
static double low(mjData*d){double lo=9;for(int g=1;g<M->ngeom;g++){if(!M->geom_contype[g])continue;double z=d->geom_xpos[3*g+2]-M->geom_size[3*g]-(M->geom_type[g]==mjGEOM_CAPSULE?fabs(d->geom_xmat[9*g+8])*M->geom_size[3*g+1]:0);if(z<lo)lo=z;}return lo;}
static int HEAPS=0;
static void tails(Env*e){for(int w=0;w<2;w++){e->wz[w]=.5+3*U(&e->r);e->wa[w]=.1+.5*U(&e->r);e->tp[w]=-.4+.7*U(&e->r);}}
// Where a try starts: 0 a real heap (dropped any way round, then gone limp), 1 somewhere on the way down from standing.
static void pool(void){PQ=malloc(8L*POOL*M->nq);PV=malloc(8L*POOL*M->nv);
#pragma omp parallel for schedule(dynamic) num_threads(NT)
 for(int p=0;p<POOL;p++){Env e;memset(&e,0,sizeof e);e.d=mj_makeData(M);e.r=99991ULL*(p+7);for(int i=0;i<20;i++)U(&e.r);mjData*d=e.d;tails(&e);int kind=PK[p]=p%2;for(int again=0;again<20;again++){mj_resetData(M,d);memset(e.fl,0,sizeof e.fl);float a[2*NA];
  if(!kind){double q[4];double n=0;for(int i=0;i<4;i++){q[i]=G(&e.r);n+=q[i]*q[i];}for(int i=0;i<4;i++)d->qpos[3+i]=q[i]/sqrt(n);for(int i=0;i<20;i++){int j=M->actuator_trnid[2*i];d->qpos[jq[i]]=M->jnt_range[2*j]+(M->jnt_range[2*j+1]-M->jnt_range[2*j])*(.2+.6*U(&e.r));}mj_kinematics(M,d);d->qpos[2]-=low(d)-.03;for(int i=0;i<20;i++)a[i]=1.1*G(&e.r);for(int t=0;t<90;t++){drive(&e,a);if(t==45)for(int i=0;i<20;i++)a[i]*=.5;}}
  else{double p=1.571+.35*G(&e.r),ro=.25*G(&e.r);double q1[4]={cos(p/2),0,sin(p/2),0},q2[4]={cos(ro/2),sin(ro/2),0,0};mju_mulQuat(d->qpos+3,q2,q1);for(int i=0;i<20;i++){int k=i%10;double t=k==3||k==7?-1.6:k==4||k==8?.35:0;d->qpos[jq[i]]=t+.2*G(&e.r)*(k<2?.3:1);a[i]=fmax(-2,fmin(2,t/(t>0?UPK[k]:DNK[k])));}for(int w=0;w<2;w++)for(int i=0;i<10;i++)a[w*10+i]=a[w*10+i];mj_kinematics(M,d);d->qpos[2]-=low(d)-.01;for(int i=0;i<20;i++)a[i]+=.5*G(&e.r);int L=2+pow(U(&e.r),1.3)*60;for(int t=0;t<L;t++)drive(&e,a);}
  if(isfinite(d->qpos[2])&&d->qpos[2]<1.3&&fabs(d->qvel[2])<8)break;}
  memcpy(PQ+p*M->nq,d->qpos,8*M->nq);memcpy(PV+p*M->nv,d->qvel,8*M->nv);mj_deleteData(d);}}
static void reset(Env*e,int p){mjData*d=e->d;mj_resetData(M,d);if(p<0){double h=.35;p=(int)(U(&e->r)*POOL/2)*2+(U(&e->r)>h);}memcpy(d->qpos,PQ+p*M->nq,8*M->nq);memcpy(d->qvel,PV+p*M->nv,8*M->nv);d->qpos[0]=d->qpos[1]=0;for(int i=7;i<M->nq;i++)d->qpos[i]+=.02*G(&e->r);e->kind=PK[p];memset(e->pa,0,sizeof e->pa);for(int w=0;w<2;w++)for(int i=0;i<NA;i++){double q=d->qpos[jq[VW[w][i]]];e->fl[w][i]=e->pa[w][i]=q/(q>0?UPK[i]:DNK[i]);if(e->pa[w][i]>2)e->fl[w][i]=e->pa[w][i]=2;if(e->pa[w][i]<-2)e->fl[w][i]=e->pa[w][i]=-2;}tails(e);e->mu=GRIP>0?GRIP:GLO*pow(GHI/GLO,U(&e->r));e->t=0;e->good=0;mj_forward(M,d);for(int w=0;w<2;w++){frame(e,w,e->h[w][0]);for(int k=1;k<13;k++)memcpy(e->h[w][k],e->h[w][0],4*FR);}}
static int act(Env*e,const float*a,float*r){mjData*d=e->d;double da=0;for(int w=0;w<2;w++)for(int i=0;i<NA;i++){double x=fmax(-2,fmin(2,a[w*NA+i]))-e->pa[w][i];da+=x*x;}drive(e,a);e->t++;push(e);mjtNum*R=d->xmat+9;double up=R[8],z=d->qpos[2],w2=0,q=0,jv2=0;for(int i=3;i<6;i++)w2+=d->qvel[i]*d->qvel[i];for(int i=0;i<20;i++){q+=d->actuator_force[i]*d->actuator_force[i];double x=d->qvel[jv[i]];jv2+=x*x;}if(jv2>800)jv2=800;if(w2>60)w2=60;double v=d->qvel[0]*d->qvel[0]+d->qvel[1]*d->qvel[1];
 static int fid[4]={0},tid[4];if(!tid[3]){const char*F[4]={"BfootL","BfootR","TfootR","TfootL"},*Q[4]={"BtoeL","BtoeR","TtoeR","TtoeL"};for(int k=0;k<4;k++){fid[k]=mj_name2id(M,mjOBJ_BODY,F[k]);tid[k]=mj_name2id(M,mjOBJ_BODY,Q[k]);}}
 double flat=0,on=0,lev=0;for(int k=0;k<4;k++){mjtNum*s=d->sensordata+(k<2?2*k:22+2*(k-2)),*X=d->xmat+9*tid[k];double H=s[0],O=s[1];int c=H+O>8;on+=c;flat+=c&&H>4&&O>4;double t=X[6]*X[6]+X[7]*X[7],good=k<2?X[8]:-X[8];if(c&&good>0)lev+=exp(-t*9);}flat/=4;on/=4;lev/=4;
 static int bp=0,tp;if(!bp){tp=mj_name2id(M,mjOBJ_BODY,"Tpelvis");bp=mj_name2id(M,mjOBJ_BODY,"Bpelvis");}double hb=(d->xpos[3*bp+2]-.12)/.5,ht=(d->xpos[3*tp+2]-.12)/.5;hb=hb<0?0:hb>1?1:hb;ht=ht<0?0:ht>1?1:ht;double belly=-R[6],h=.25*(hb+ht)+.5*(hb<ht?hb:ht);z=.12+.54*fmin(1.2,fmin(hb,ht));double tall=exp(-pow(fmax(0,.66-z)/.13,2)),st=exp(-(1-belly)*3)*tall;*r=1.0*h+.3*(belly+1)*(.4+.6*h)+.25*on*h+.8*st+st*(.4*on+.7*flat+.7*lev)+.2*st*exp(-v*6)-.012*da-6e-7*q-2.5e-4*jv2-.004*w2;if(belly>.75&&z>.52&&on>.99)e->good++;else e->good=0;if(!isfinite(*r)){*r=0;return 1;}return !isfinite(z)||z>2.2;}
static Net pi,vf;static float NOISE=0,LSG[NA];static void save(const char*f,float*ls){FILE*p=fopen(f,"wb");for(int l=0;l<3;l++){fwrite(pi.w[l],4,pi.n[l]*pi.n[l+1],p);fwrite(pi.b[l],4,pi.n[l+1],p);}fwrite(ls,4,NA,p);fclose(p);}
static void load(const char*f,float*ls){FILE*p=fopen(f,"rb");if(!p)exit(3);size_t k=0;for(int l=0;l<3;l++){k+=fread(pi.w[l],4,pi.n[l]*pi.n[l+1],p);k+=fread(pi.b[l],4,pi.n[l+1],p);}k+=fread(ls,4,NA,p);fclose(p);}
// n fresh starts from real heaps: how many end up standing for the last second, and how long it took
static double test(int n,int seed,double*tm,const char*dump,int which){int ok=0;double tt=0;FILE*F=dump?fopen(dump,"wb"):0;
#pragma omp parallel for schedule(dynamic) num_threads(NT) reduction(+:ok,tt)
 for(int k=0;k<n;k++){if(which>=0&&k!=which)continue;int th=omp_get_thread_num();Env e;memset(&e,0,sizeof e);e.d=mj_makeData(M);e.r=77777ULL*(k+1)+seed;for(int i=0;i<9;i++)U(&e.r);reset(&e,(int)(U(&e.r)*POOL/2)*2);float o[MAXO],c[MAXO],a[2*NA],r;int first=0;for(int t=0;t<EP;t++){for(int w=0;w<2;w++){obs(&e,w,o,c);memcpy(a+w*NA,fwd(&pi,o,th),4*NA);if(NOISE>0)for(int i=0;i<NA;i++)a[w*NA+i]+=NOISE*expf(LSG[i])*G(&e.r);}if(act(&e,a,&r))break;if(e.good==25&&!first)first=t-24;if(F)fwrite(e.d->qpos,8,M->nq,F);if(e.good==0)first=0;}if(e.good>=50){ok++;tt+=first*.02;}mj_deleteData(e.d);}if(F)fclose(F);*tm=ok?tt/ok:0;return (double)ok/n;}
int main(int c_,char**v_){char er[500];M=mj_loadXML("m.xml",0,er,500);if(!M){puts(er);return 1;}for(int i=0;i<4;i++){const char*b[4]={"BbellyP","BbellyR","TbellyP","TbellyR"},*q[4]={"BtailP","BtailY","TtailP","TtailY"};BI[i]=mj_name2id(M,mjOBJ_ACTUATOR,b[i]);TI[i]=mj_name2id(M,mjOBJ_ACTUATOR,q[i]);}for(int i=0;i<28;i++){int j=M->actuator_trnid[2*i];jq[i]=M->jnt_qposadr[j];jv[i]=M->jnt_dofadr[j];}{double P=getenv("POWER")?atof(getenv("POWER")):.5;for(int i=0;i<M->nu;i++){int t=0;for(int k=0;k<4;k++)t|=TI[k]==i;if(t)continue;M->actuator_gainprm[mjNGAIN*i]*=P;M->actuator_biasprm[mjNBIAS*i+1]*=P;M->actuator_forcerange[2*i]*=P;M->actuator_forcerange[2*i+1]*=P;}}u64 rs=4242+atoi(v_[2]);for(int i=0;i<20;i++)U(&rs);float ls[NA],gl[NT][NA]={{0}},ml[NA]={0},vl[NA]={0};for(int i=0;i<NA;i++)ls[i]=-.5;init(&pi,NO,NA,.01,&rs);for(int i=0;i<NT;i++)MT[i]=mj_copyModel(0,M);if(getenv("GRIP"))GRIP=atof(getenv("GRIP"));pool();
 if(getenv("NOISE"))NOISE=atof(getenv("NOISE"));if(!strcmp(v_[1],"test")){load(v_[3],ls);memcpy(LSG,ls,sizeof ls);double tm,s=test(atoi(v_[4]),atoi(v_[5]),&tm,0,-1);printf("%s: got up %.1f%%, in %.1f s\n",v_[3],s*100,tm);return 0;}
 if(!strcmp(v_[1],"film")){load(v_[3],ls);memcpy(LSG,ls,sizeof ls);double tm;test(atoi(v_[5])+1,atoi(v_[4]),&tm,v_[6],atoi(v_[5]));return 0;}
 double lim=atof(v_[1]);const char*tag=v_[3];if(c_>4)load(v_[4],ls);
 static Env E[NE];for(int e=0;e<NE;e++){E[e].d=mj_makeData(M);E[e].r=1234567ULL*(e+3)+rs;for(int i=0;i<9;i++)U(&E[e].r);reset(&E[e],-1);E[e].t=U(&E[e].r)*EP*.9;}{float o[MAXO],c[MAXO];obs(&E[0],0,o,c);}init(&vf,NC,1,1,&rs);
 int SS=NE*2,B=SS*T;float*O=malloc(4L*B*NO),*C=malloc(4L*B*NC),*A=malloc(4L*B*NA),*LP=malloc(4*B),*R=malloc(4*B),*V=malloc(4*B),*AD=malloc(4*B),*RT=malloc(4*B);char*DN=malloc(B);int*ix=malloc(4*B);struct timespec t0,t1;clock_gettime(CLOCK_MONOTONIC,&t0);double tot=0,best=-1,nexts=0;int ad=0,snap=0;float lr=3e-4;const float gam=.993f;int warm=c_>4?6:0;
 for(int it=0;;it++){
#pragma omp parallel for schedule(dynamic) num_threads(NT)
  for(int e=0;e<NE;e++){int th=omp_get_thread_num();for(int t=0;t<T;t++){float aa[2*NA],r;for(int w=0;w<2;w++){int k=t*SS+e*2+w;obs(&E[e],w,O+(long)k*NO,C+(long)k*NC);float*mu=fwd(&pi,O+(long)k*NO,th);float lp=0;for(int i=0;i<NA;i++){float n=G(&E[e].r);A[k*NA+i]=aa[w*NA+i]=mu[i]+expf(ls[i])*n;lp+=-.5f*n*n-ls[i];}LP[k]=lp;V[k]=fwd(&vf,C+(long)k*NC,th)[0];}
    int dn=act(&E[e],aa,&r),to=!dn&&E[e].t>=EP;for(int w=0;w<2;w++){int k=t*SS+e*2+w;R[k]=.1f*r;DN[k]=dn||to;if(to){float o[MAXO],c[MAXO];obs(&E[e],w,o,c);R[k]+=gam*fwd(&vf,c,th)[0];}}if(dn||to)reset(&E[e],-1);}
   for(int w=0;w<2;w++){int s=e*2+w;float o[MAXO],c[MAXO];obs(&E[e],w,o,c);float nv=fwd(&vf,c,th)[0],g=0;for(int t=T-1;t>=0;t--){int k=t*SS+s;float nd=1-DN[k],dl=R[k]+gam*nv*nd-V[k];g=dl+gam*.95f*nd*g;AD[k]=g;RT[k]=g+V[k];nv=V[k];}}}
  tot+=B/2;double m=0,s=0;for(int k=0;k<B;k++)m+=AD[k];m/=B;for(int k=0;k<B;k++)s+=(AD[k]-m)*(AD[k]-m);s=sqrt(s/B)+1e-6;for(int k=0;k<B;k++){AD[k]=(AD[k]-m)/s;ix[k]=k;}double rw=0;for(int k=0;k<B;k++)rw+=DN[k]?0:R[k]*10;rw/=B;
  int MB=1536;for(int ep=0;ep<5;ep++){for(int k=B-1;k>0;k--){int j=U(&rs)*(k+1),q=ix[k];ix[k]=ix[j];ix[j]=q;}double kl=0;for(int b=0;b+MB<=B;b+=MB){
#pragma omp parallel for schedule(static) num_threads(NT) reduction(+:kl)
    for(int q=b;q<b+MB;q++){int th=omp_get_thread_num(),k=ix[q];if(it>=warm){float*mu=fwd(&pi,O+(long)k*NO,th),lp=0,n[NA];for(int i=0;i<NA;i++){n[i]=(A[k*NA+i]-mu[i])*expf(-ls[i]);lp+=-.5f*n[i]*n[i]-ls[i];}float ra=expf(lp-LP[k]);kl+=LP[k]-lp;int clip=(AD[k]>0&&ra>1.2f)||(AD[k]<0&&ra<.8f);float g[NA];for(int i=0;i<NA;i++){float q1=clip?0:-AD[k]*ra;g[i]=q1*n[i]*expf(-ls[i]);gl[th][i]+=q1*(n[i]*n[i]-1)-.003f;}bwd(&pi,g,th);}float gv=fwd(&vf,C+(long)k*NC,th)[0]-RT[k];bwd(&vf,&gv,th);}
    ad++;if(it>=warm){stepn(&pi,lr,MB,ad);for(int i=0;i<NA;i++){gl[0][i]+=gl[1][i];gl[1][i]=0;}adam(ls,gl[0],ml,vl,NA,lr,1./MB,ad);}stepn(&vf,1e-3,MB,ad);}kl/=B;if(kl>.025){lr*=.75f;if(lr<5e-5)lr=5e-5;break;}else if(kl<.008&&lr<6e-4)lr*=1.1f;}
  clock_gettime(CLOCK_MONOTONIC,&t1);double el=t1.tv_sec-t0.tv_sec;if(it==0||el>=nexts||el>lim){nexts=el+(el<900?15:60);double tm,z=test(100,5,&tm,0,-1);printf("%5.0fs %6.2fM got up %3.0f%% in %.1f s | reward %.2f spread %.2f\n",el,tot/1e6,z*100,tm,rw,exp(ls[3]));fflush(stdout);char f[80];sprintf(f,"copies/%s-%03d.bin",tag,snap++);save(f,ls);if(z>=best){best=z;sprintf(f,"%s-best.bin",tag);save(f,ls);}sprintf(f,"%s-last.bin",tag);save(f,ls);}if(el>lim)break;}return 0;}
