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
#define T 128
#define H1 96
#define H2 64
#define MAXO 200
#define EP 500
static unsigned long long rs; static double U(){rs^=rs<<13;rs^=rs>>7;rs^=rs<<17;return (rs>>11)*1.1102230246251565e-16;}
static double G(){return sqrt(-2*log(U()+1e-12))*cos(6.283185*U());}
typedef struct{int n[4];float*w[3],*b[3],*gw[3],*gb[3],*m[6],*v[6];float a[4][MAXO];}Net;
static void init(Net*N,int i,int o,double last){int n[4]={i,H1,H2,o};memcpy(N->n,n,sizeof n);for(int l=0;l<3;l++){int c=n[l],r=n[l+1];N->w[l]=malloc(4*c*r);N->b[l]=calloc(r,4);N->gw[l]=calloc(c*r,4);N->gb[l]=calloc(r,4);N->m[2*l]=calloc(c*r,4);N->v[2*l]=calloc(c*r,4);N->m[2*l+1]=calloc(r,4);N->v[2*l+1]=calloc(r,4);double s=(l==2?last:1.)/sqrt(c);for(int k=0;k<c*r;k++)N->w[l][k]=G()*s;}}
static float*fwd(Net*N,const float*x){memcpy(N->a[0],x,4*N->n[0]);for(int l=0;l<3;l++){int c=N->n[l],r=N->n[l+1];for(int i=0;i<r;i++){float s=N->b[l][i];const float*w=N->w[l]+i*c,*a=N->a[l];for(int j=0;j<c;j++)s+=w[j]*a[j];N->a[l+1][i]=l<2?tanhf(s):s;}}return N->a[3];}
static void bwd(Net*N,float*g){float d[MAXO],e[MAXO];memcpy(d,g,4*N->n[3]);for(int l=2;l>=0;l--){int c=N->n[l],r=N->n[l+1];if(l<2)for(int i=0;i<r;i++)d[i]*=1-N->a[l+1][i]*N->a[l+1][i];memset(e,0,4*c);for(int i=0;i<r;i++){float q=d[i];N->gb[l][i]+=q;float*gw=N->gw[l]+i*c,*w=N->w[l]+i*c,*a=N->a[l];for(int j=0;j<c;j++){gw[j]+=q*a[j];e[j]+=q*w[j];}}memcpy(d,e,4*c);}}
static double gn(Net*N){double s=0;for(int l=0;l<3;l++){int c=N->n[l]*N->n[l+1];for(int k=0;k<c;k++)s+=N->gw[l][k]*N->gw[l][k];}return sqrt(s);}
static void adam1(float*p,float*g,float*m,float*v,int n,float lr,float sc,int t){float c1=1-powf(.9,t),c2=1-powf(.999,t);for(int k=0;k<n;k++){float q=g[k]*sc;g[k]=0;m[k]=.9f*m[k]+.1f*q;v[k]=.999f*v[k]+.001f*q*q;p[k]-=lr*(m[k]/c1)/(sqrtf(v[k]/c2)+1e-6f);}}
static void step(Net*N,float lr,int bs,int t){double g=gn(N)/bs;float sc=(g>.5?.5/g:1.)/bs;for(int l=0;l<3;l++){adam1(N->w[l],N->gw[l],N->m[2*l],N->v[2*l],N->n[l]*N->n[l+1],lr,sc,t);adam1(N->b[l],N->gb[l],N->m[2*l+1],N->v[2*l+1],N->n[l+1],lr,sc,t);}}
typedef struct{mjData*d;float h[11][FR];float pa[NA];int t;double ph[NA],fq[NA],am[NA];}Env;
static mjModel*M;static int UP,NO,NC;static const int lag[NH]={0,2,5,10};
static float K[NA]={.5,.3,.3,.6,.6,.6,.3,.6,.6,.6};
static void frame(Env*e,float*f){mjData*d=e->d;for(int i=0;i<NA;i++){int j=M->actuator_trnid[2*i];f[i]=d->qpos[M->jnt_qposadr[j]];f[10+i]=.1*d->qvel[M->jnt_dofadr[j]];f[20+i]=e->pa[i];}for(int i=0;i<4;i++)f[30+i]=d->sensordata[i]/300;for(int i=0;i<3;i++){f[34+i]=d->sensordata[4+i]/500;f[37+i]=d->sensordata[7+i]/150;}for(int i=0;i<FR;i++){if(f[i]>5)f[i]=5;if(f[i]<-5)f[i]=-5;}}
static void priv(Env*e,float*f){mjData*d=e->d;mjtNum*R=d->xmat+9;f[0]=R[6];f[1]=R[7];f[2]=R[8];for(int i=0;i<3;i++)f[3+i]=.2*d->qvel[3+i];}
static void obs(Env*e,float*o,float*c){for(int k=0;k<NH;k++)memcpy(o+k*FR,e->h[lag[k]],4*FR);float p[6];priv(e,p);if(UP)memcpy(o+NH*FR,p,24);
 memcpy(c,e->h[0],4*FR);memcpy(c+FR,p,24);mjData*d=e->d;c[46]=d->qpos[2];for(int i=0;i<3;i++)c[47+i]=d->qvel[i];for(int i=0;i<NA;i++){int j=M->actuator_trnid[2*(NA+i)];c[50+i]=d->qpos[M->jnt_qposadr[j]];c[60+i]=.1*d->qvel[M->jnt_dofadr[j]];}c[70]=d->subtree_com[3]-.5*(d->site_xpos[0]+d->site_xpos[0]);}
static void push(Env*e){memmove(e->h[1],e->h[0],4*FR*10);frame(e,e->h[0]);}
static void reset(Env*e){mjData*d=e->d;mj_resetData(M,d);for(int i=7;i<M->nq;i++)d->qpos[i]+=.04*G();for(int i=0;i<M->nv;i++)d->qvel[i]=.05*G();d->qpos[2]=.985;for(int i=0;i<NA;i++){e->pa[i]=0;e->ph[i]=6.28*U();e->fq[i]=.4+1.0*U();e->am[i]=(i<2?.12:.45)*U();}e->t=0;mj_forward(M,d);frame(e,e->h[0]);for(int k=1;k<11;k++)memcpy(e->h[k],e->h[0],4*FR);}
static int act(Env*e,const float*a,float*r){mjData*d=e->d;double da=0;for(int i=0;i<NA;i++){float u=a[i];if(u>2)u=2;if(u<-2)u=-2;da+=(u-e->pa[i])*(u-e->pa[i]);e->pa[i]=u;d->ctrl[i]=K[i]*u;double tt=e->t*.02;d->ctrl[NA+i]=e->am[i]*sin(6.283*e->fq[i]*tt+e->ph[i])*(tt<.5?tt*2:1);}
 for(int k=0;k<5;k++)mj_step(M,d);e->t++;push(e);double up=d->xmat[9+8],z=d->qpos[2],v=d->qvel[0]*d->qvel[0]+d->qvel[1]*d->qvel[1],w=0,q=0;for(int i=3;i<6;i++)w+=d->qvel[i]*d->qvel[i];for(int i=0;i<NA;i++)q+=d->actuator_force[i]*d->actuator_force[i];
 *r=.4+.8*exp(-(1-up)*12)+.5*exp(-pow((z-.95)/.12,2))+.5*exp(-v*3)-.02*w-.015*da-1.2e-6*q; if(!isfinite(*r))*r=0;return z<.62||up<.4||!isfinite(z);}
static Env E[NE];static float*O,*C,*A,*LP,*R,*V,*AD,*RT;static char*DN;
static void loadn(Net*N,const char*f){FILE*p=fopen(f,"rb");for(int l=0;l<3;l++){if(fread(N->w[l],4,N->n[l]*N->n[l+1],p)<1)exit(2);if(fread(N->b[l],4,N->n[l+1],p)<1)exit(2);}fclose(p);}
static FILE*DF;static int SEED=777;
static double evalp(Net*pi,int n,int zero,double*all){double s=0;int full=0;Env*e=&E[NE-1];static Env ev;ev.d=mj_makeData(M);unsigned long long sv=rs;rs=SEED;for(int k=0;k<n;k++){reset(&ev);float o[MAXO],c[MAXO],a[NA]={0},r;int t=0;for(;t<EP;t++){obs(&ev,o,c);if(!zero)memcpy(a,fwd(pi,o),4*NA);int dd=act(&ev,a,&r);if(DF&&k==0&&t%5==4){fwrite(ev.d->qpos,8,M->nq,DF);}if(dd)break;}s+=t*.02;full+=t>=EP;}rs=sv;mj_deleteData(ev.d);*all=(double)full/n;return s/n;}
int main(int c_,char**v_){UP=atoi(v_[1]);double lim=atof(v_[2]);rs=12345+atoi(v_[3]);char er[500];M=mj_loadXML("m.xml",0,er,500);if(!M){puts(er);return 1;}NO=NH*FR+(UP?6:0);NC=71;Net pi,vf;init(&pi,NO,NA,.01);init(&vf,NC,1,1);float ls[NA],gl[NA]={0},ml[NA]={0},vl[NA]={0};for(int i=0;i<NA;i++)ls[i]=-.9;
 if(c_>5){SEED=atoi(v_[5]);double q;int z=v_[4][0]=='-';if(!z)loadn(&pi,v_[4]);DF=c_>6?fopen(v_[6],"wb"):0;double m=evalp(&pi,200,z,&q);printf("%s: stands %.2f s, full 10 s %.1f%%\n",v_[4],m,q*100);return 0;}
 if(c_>4){loadn(&pi,v_[4]);for(int i=0;i<NA;i++)ls[i]=-1.75;}
 int B=NE*T;O=malloc(4L*B*NO);C=malloc(4L*B*NC);A=malloc(4L*B*NA);LP=malloc(4*B);R=malloc(4*B);V=malloc(4*(B+NE));AD=malloc(4*B);RT=malloc(4*B);DN=malloc(B);int*ix=malloc(4*B);
 for(int e=0;e<NE;e++){E[e].d=mj_makeData(M);reset(&E[e]);}double al,z0=evalp(&pi,40,1,&al);printf("up=%d no brain: %.2f s\n",UP,z0);fflush(stdout);struct timespec t0,t1;clock_gettime(CLOCK_MONOTONIC,&t0);long tot=0;int ad=0;float best=0;if(c_>4)best=evalp(&pi,40,0,&al);double simt=0;
 for(int it=0;;it++){struct timespec a0,a1;clock_gettime(CLOCK_MONOTONIC,&a0);for(int t=0;t<T;t++)for(int e=0;e<NE;e++){int k=t*NE+e;obs(&E[e],O+(long)k*NO,C+(long)k*NC);float*mu=fwd(&pi,O+(long)k*NO);float lp=0;for(int i=0;i<NA;i++){float n=G();A[k*NA+i]=mu[i]+expf(ls[i])*n;lp+=-.5f*n*n-ls[i];}LP[k]=lp;V[k]=fwd(&vf,C+(long)k*NC)[0];int dn=act(&E[e],A+k*NA,&R[k]);DN[k]=dn;if(!dn&&E[e].t>=EP){float o[MAXO],c[MAXO];obs(&E[e],o,c);R[k]+=.99f*10*fwd(&vf,c)[0];DN[k]=1;dn=1;}if(dn)reset(&E[e]);R[k]*=.1f;}
  /* value in units of reward*0.1 ; timeouts: undo scale */
  for(int e=0;e<NE;e++){float o[MAXO],c[MAXO];obs(&E[e],o,c);float nv=fwd(&vf,c)[0],g=0;for(int t=T-1;t>=0;t--){int k=t*NE+e;float nd=1-DN[k],dl=R[k]+.99f*nv*nd-V[k];g=dl+.99f*.95f*nd*g;AD[k]=g;RT[k]=g+V[k];nv=V[k];}}
  clock_gettime(CLOCK_MONOTONIC,&a1);simt+=a1.tv_sec-a0.tv_sec+(a1.tv_nsec-a0.tv_nsec)*1e-9;tot+=B;double m=0,s=0;for(int k=0;k<B;k++)m+=AD[k];m/=B;for(int k=0;k<B;k++)s+=(AD[k]-m)*(AD[k]-m);s=sqrt(s/B)+1e-6;for(int k=0;k<B;k++){AD[k]=(AD[k]-m)/s;ix[k]=k;}
  static float lr=3e-4;for(int ep=0;ep<5;ep++){for(int k=B-1;k>0;k--){int j=U()*(k+1),q=ix[k];ix[k]=ix[j];ix[j]=q;}double kl=0;for(int b=0;b<B;b+=512){for(int q=b;q<b+512;q++){int k=ix[q];float*mu=fwd(&pi,O+(long)k*NO),lp=0,n[NA];for(int i=0;i<NA;i++){n[i]=(A[k*NA+i]-mu[i])*expf(-ls[i]);lp+=-.5f*n[i]*n[i]-ls[i];}float ra=expf(lp-LP[k]);kl+=LP[k]-lp;int clip=(AD[k]>0&&ra>1.2f)||(AD[k]<0&&ra<.8f);float g[NA];for(int i=0;i<NA;i++){float q1=clip?0:-AD[k]*ra;g[i]=q1*n[i]*expf(-ls[i]);gl[i]+=q1*(n[i]*n[i]-1)-.002f;}bwd(&pi,g);float vv=fwd(&vf,C+(long)k*NC)[0],gv=vv-RT[k];bwd(&vf,&gv);}ad++;step(&pi,lr,512,ad);step(&vf,1e-3,512,ad);adam1(ls,gl,ml,vl,NA,lr,1./512,ad);}kl/=B;if(kl>.03){lr*=.7f;if(lr<5e-5)lr=5e-5;break;}else if(kl<.008&&lr<8e-4)lr*=1.1f;}
  clock_gettime(CLOCK_MONOTONIC,&t1);double el=t1.tv_sec-t0.tv_sec;if(it%40==39||el>lim){double z=evalp(&pi,40,0,&al);printf("%4.0fs tries %.2fM stands %.2f s, full 10 s: %.0f%% (lr %.1e std %.2f)\n",el,tot/1e6,z,al*100,lr,exp(ls[3]));fflush(stdout);if(z>=best){best=z;char f[40];sprintf(f,"brain%d.bin",UP);FILE*p=fopen(f,"wb");for(int l=0;l<3;l++){fwrite(pi.w[l],4,pi.n[l]*pi.n[l+1],p);fwrite(pi.b[l],4,pi.n[l+1],p);}fclose(p);}}
  if(el>lim)break;}
 printf("steps/s %.0f, physics share %.0f%%, best %.2f\n",tot/((double)lim),100*simt/lim,best);}
