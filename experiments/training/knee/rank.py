import subprocess,glob,re,sys,os
D='/tmp/rk';os.makedirs(D,exist_ok=True);out=[]
done=set()
for f in sorted(glob.glob(sys.argv[1])):
    if len(sys.argv)>2 and int(re.findall(r'(\d+)\.npz',f)[0])%int(sys.argv[2]): continue
    subprocess.run(['python3','dump.py',f,'5'],check=True);t=subprocess.run(['./knee','test','1','none','150','77'],env=dict(os.environ,WG='0'),capture_output=True,text=True).stdout.split('\n')[-2]
    g=re.search(r'jerk ([\d.]+) \| two feet\s+(\d+)%.*?held\s+(\d+)% got up\s+(\d+)%.*?rise ([\d.]+).*?back (\d+)%.*?moves (\d+)',t);out.append((int(g[2]),float(g[1]),g[3],g[4],g[5],g[6],g[7],f))
out.sort(key=lambda o:-(o[0]-20*(o[1]-3)))
print('two feet, jerk, knee, up, rise, back work, back bend')
for o in out[:14]: print(*o)
print(len(out),'tested')
