"""Second half of the shapes for breeding: samples colours, writes public/shapes/<slug>.shape, and a sheet on which one
sees which way each elephant faces (left: seen from +z, right: seen from +x).
python pipeline/shapes.py work/shapes slug1 slug2 ..."""
import numpy as np, sys, os, gzip, json, struct
from PIL import Image, ImageDraw
S = sys.argv[1] + '/'; names = sys.argv[2:]
rng=np.random.default_rng(1);tiles=[]
for s in names:
    p=np.fromfile(S+s+'.pos','<f4').reshape(-1,3);i=np.fromfile(S+s+'.idx','<u4').reshape(-1,3);uv=np.fromfile(S+s+'.uv','<f4').reshape(-1,2);mat=np.fromfile(S+s+'.mat','u1')
    mats=json.load(open(S+s+'.mats.json'));pics=[np.asarray(Image.open(f'{S}{s}.{j}.webp').convert('RGB')) if m['img'] else None for j,m in enumerate(mats)]
    lo=p.min(0);hi=p.max(0);k=1.9/(hi[1]-lo[1]);p=(p-[(lo[0]+hi[0])/2,lo[1],(lo[2]+hi[2])/2])*k
    a,b,c=p[i[:,0]],p[i[:,1]],p[i[:,2]];n=np.cross(b-a,c-a);ar=np.linalg.norm(n,axis=1);
    def pick(m):
        t=rng.choice(len(i),m,p=ar/ar.sum());r=rng.random((m,2));r[r.sum(1)>1]=1-r[r.sum(1)>1];q=a[t]+(b[t]-a[t])*r[:,:1]+(c[t]-a[t])*r[:,1:];
        u=uv[i[t,0]]+(uv[i[t,1]]-uv[i[t,0]])*r[:,:1]+(uv[i[t,2]]-uv[i[t,0]])*r[:,1:];which=mat[i[t,0]];col=np.zeros((m,3))
        for j,(x,im) in enumerate(zip(mats,pics)):
            k=which==j;c0=np.ones((k.sum(),3))
            if im is not None:
                h,w=im.shape[:2];e=im[np.clip((u[k,1]%1*h).astype(int),0,h-1),np.clip((u[k,0]%1*w).astype(int),0,w-1)]/255;c0=np.where(e<=.04045,e/12.92,((e+.055)/1.055)**2.4)
            c0=c0*(np.array(x['color']) if im is not None or min(x['color'])<.97 else .35);col[k]=np.where(c0<=.0031308,c0*12.92,1.055*np.maximum(c0,1e-9)**(1/2.4)-.055)
        col=np.round(np.clip(col,0,1)*255).astype(np.uint8)
        return q,col,n[t]/np.maximum(ar[t],1e-12)[:,None]
    q,col,_=pick(6000);pts=np.concatenate([np.round(q*8000).astype('<i2').view(np.uint8).reshape(-1,6),col.astype(np.uint8)],1).tobytes();head=open(S+s+'.json','rb').read()
    os.makedirs('public/shapes',exist_ok=True);open(f'public/shapes/{s}.shape','wb').write(gzip.compress(struct.pack('<I',len(head))+head+open(S+s+'.d','rb').read()+pts,9,mtime=0))
    q,col,nn=pick(60000);im=Image.new('RGB',(264,150),(70,80,90))
    for v,(ax,dep,sg) in enumerate([(0,2,1),(2,0,-1)]): # from +z with x to the right; from +x with -z to the right
        X=q[:,ax]*sg;f=130/max(1.9,X.max()-X.min(),);x=(X-(X.max()+X.min())/2)*f+65;y=140-q[:,1]*f;o=np.argsort(q[:,dep]);A=np.array(im);sh=np.clip(.45+.6*nn[o,dep],.25,1.1);xi=(x[o]+v*132).astype(int).clip(0,262);yi=y[o].astype(int).clip(0,148);cc=np.clip(col[o]*sh[:,None],0,255).astype(np.uint8);
        for dx in (0,1):
            for dy in (0,1): A[yi+dy,xi+dx]=cc
        im=Image.fromarray(A)
    tiles.append((s,im))
for b in range(0,len(tiles),56):
    t=tiles[b:b+56];W=Image.new('RGB',(7*268,8*166),'white');d=ImageDraw.Draw(W)
    for j,(s,im) in enumerate(t): W.paste(im,(j%7*268,j//7*166+14));d.text((j%7*268+2,j//7*166+1),f'{b+j} {s[:36]}',fill='black')
    W.save(f'{S}facing{b//56}.png')
