import numpy as np,trimesh,sys
from skimage.measure import marching_cubes
from multiprocessing import Pool
V=np.array
class E:  # the skeleton: a handful of joints and curves, the same for every style
    body=V([0,1.0,0]);head=V([.86,1.3,0])
    trunk=V([[1.08,1.28,0],[1.36,1.08,0],[1.46,.7,0],[1.5,.34,0],[1.68,.16,0],[1.84,.3,0]])
    tusk=V([[1.1,1.06,.16],[1.3,.92,.22],[1.52,.98,.24]]);tail=V([[-.74,1.1,0],[-.92,.9,0],[-.94,.6,0]])
    legs=[V([x,.72,z]) for x in(.45,-.46) for z in(.27,-.27)]
def spline(p,n=40):
    from scipy.interpolate import CubicSpline
    t=np.r_[0,np.cumsum(np.linalg.norm(np.diff(p,axis=0),axis=1))];return CubicSpline(t,p)(np.linspace(0,t[-1],n))
def grid(n,lo=(-1.25,-.06,-.95),hi=(2.05,1.95,.95)):
    s=(hi[0]-lo[0])/n;ax=[np.arange(a,b+s,s) for a,b in zip(lo,hi)];return np.stack(np.meshgrid(*ax,indexing='ij'),-1).astype(np.float32),s,V(lo)
def ell(P,c,r,yaw=0,roll=0):
    q=P-V(c,np.float32)
    if yaw: q=np.stack([q[...,0]*np.cos(yaw)+q[...,2]*np.sin(yaw),q[...,1],-q[...,0]*np.sin(yaw)+q[...,2]*np.cos(yaw)],-1)
    r=V(r,np.float32);k=np.linalg.norm(q/r,axis=-1);return (k-1)*k/np.maximum(np.linalg.norm(q/r**2,axis=-1),1e-4)
def seg(P,a,b,ra,rb):
    a,b=V(a,np.float32),V(b,np.float32);d=b-a;t=((P-a)@d/(d@d)).clip(0,1);return np.linalg.norm(P-a-t[...,None]*d,axis=-1)-(ra+(rb-ra)*t)
def tube(P,pts,ra,rb,n=14):
    c=spline(pts,n);r=np.linspace(ra,rb,n);out=None
    for i in range(n-1):
        d=seg(P,c[i],c[i+1],r[i],r[i+1]);out=d if out is None else np.minimum(out,d)
    return out
def su(a,b,k):
    if k<=0:return np.minimum(a,b)
    h=np.maximum(k-abs(a-b),0)/k;return np.minimum(a,b)-h*h*k/4
def box(P,c,h,r=.0,yaw=0,tilt=0):
    q=P-V(c,np.float32)
    if yaw:q=np.stack([q[...,0]*np.cos(yaw)+q[...,2]*np.sin(yaw),q[...,1],-q[...,0]*np.sin(yaw)+q[...,2]*np.cos(yaw)],-1)
    if tilt:q=np.stack([q[...,0]*np.cos(tilt)+q[...,1]*np.sin(tilt),-q[...,0]*np.sin(tilt)+q[...,1]*np.cos(tilt),q[...,2]],-1)
    d=abs(q)-V(h,np.float32)+r;return np.linalg.norm(np.maximum(d,0),axis=-1)+np.minimum(d.max(-1),0)-r
def clay(P,k=.16,fat=1,ear=1,leg=.17):
    d=ell(P,E.body,(.78*fat,.54*fat,.5*fat));d=su(d,ell(P,E.head,(.36,.37,.32)),k);d=su(d,tube(P,E.trunk,.2,.075),k*.8)
    for l in E.legs:d=su(d,seg(P,l,l*V([1,0,1])+V([0,.1,0]),leg,leg*1.05),k)
    m=P*V([1,1,1]);m[...,2]=abs(m[...,2])
    d=su(d,ell(m,(.7,1.28,.5*ear),(.33*ear,.42*ear,.06),yaw=.75),k*.35);d=su(d,tube(m,E.tusk,.055,.02),.03);d=su(d,tube(P,E.tail,.05,.035),.06)
    return np.maximum(d,-P[...,1])
def mesh(d,s,lo,name=None):
    d=np.pad(d,1,constant_values=1);v,f,_,_=marching_cubes(-d,0);v=(v-1)*s+lo;m=trimesh.Trimesh(v,f[:,::-1] if False else f);
    if m.volume<0:m.invert()
    return m
def simp(m,n):
    import pymeshlab;ms=pymeshlab.MeshSet();ms.add_mesh(pymeshlab.Mesh(m.vertices,m.faces));ms.meshing_decimation_quadric_edge_collapse(targetfacenum=n,preservetopology=True);c=ms.current_mesh();return trimesh.Trimesh(c.vertex_matrix(),c.face_matrix())
N=190
def s_clay():P,s,lo=grid(N);return mesh(clay(P),s,lo),0
def s_facet():P,s,lo=grid(110);return simp(mesh(clay(P,.12),s,lo),340),1
def s_origami():
    P,s,lo=grid(110);m=P.copy();m[...,2]=abs(m[...,2]);d=np.minimum(clay(P,.05,.92,1.25,.12),1e9);return simp(mesh(d,s,lo),110),1
def s_blocks():
    n=30;P,s,lo=grid(n);d=clay(P,.1);on=np.argwhere(d<.02);c=trimesh.util.concatenate([trimesh.creation.box((s*.94,)*3,trimesh.transformations.translation_matrix(lo+(i)*s)) for i in on if any(not(0<=j[a]<d.shape[a]) or d[tuple(j)]>=.02 for a in range(3) for j in [[i[0]+(a==0)*q,i[1]+(a==1)*q,i[2]+(a==2)*q] for q in(-1,1)])]);return c,1
def s_deco():
    P,s,lo=grid(N);m=P.copy();m[...,2]=abs(m[...,2]);d=box(P,(-.05,1.05,0),(.72,.42,.4),.03,tilt=.12);d=np.minimum(d,box(P,(.82,1.32,0),(.32,.32,.27),.02,tilt=-.25))
    for i,(x,y,h) in enumerate(((1.16,1.12,.2),(1.3,.86,.18),(1.38,.58,.17),(1.44,.33,.15),(1.62,.16,.1))):d=np.minimum(d,box(P,(x,y,0),((.17-.02*i) if i<4 else .2,h,.15-.018*i),.015,tilt=-.18 if i<4 else 0))
    for k in range(3):d=np.minimum(d,box(m,(.62-.11*k,1.3+.0*k,.34+.07*k),(.2,.42-.09*k,.035),.01,yaw=.35))
    for l in E.legs:
        for k in range(3):d=np.minimum(d,box(P,(l[0],.18+.0*k,l[2]),(.2-.035*k,.18+.24*k,.17-.03*k),.01))
    d=np.minimum(d,box(m,(1.3,.98,.2),(.26,.035,.03),.01,tilt=.2));return mesh(np.maximum(d,-P[...,1]),s,lo),1
def s_balloon():
    P,s,lo=grid(N);d=None
    def add(c,r):
        nonlocal d;q=ell(P,c,r);d=q if d is None else su(d,q,.03)
    for x in(-.52,-.18,.16):add((x,1.02,0),(.23,.36,.36))
    add((.62,1.3,0),(.3,.33,.31));c=spline(E.trunk,8)
    for i in range(1,8):add(c[i],(.135-.008*i,)*3)
    for l in E.legs:
        for y in(.58,.3):add((l[0],y,l[2]*1.05),(.155,.17,.155))
        add((l[0]+.03,.1,l[2]*1.05),(.17,.11,.17))
    for z in(1,-1):add((.45,1.5,.42*z),(.2,.26,.13));add((.5,1.15,.46*z),(.17,.2,.12));add((1.02,1.02,.24*z),(.17,.07,.07))
    add((-.86,1.12,0),(.13,.1,.1));return mesh(np.maximum(d,-P[...,1]),s,lo),0
def s_slices():
    P,s,lo=grid(N);d=clay(P,.12);w=.115;band=abs((P[...,0]/w)%1-.5)*w-.03;d=np.maximum(d,band);r=np.minimum(seg(P,(-.7,1.05,0),(1.1,1.2,0),.045,.045),seg(P,(-.55,.45,0),(.6,.45,0),.001,.001));t=tube(P,E.trunk[1:],.03,.03);d=np.minimum(d,np.minimum(r,t));return mesh(d,s,lo),1
def s_rings():
    P,s,lo=grid(230);d=clay(P,.16,1,1.05);w=.075;c=(P[...,1]/w)%1-.5;return mesh(np.maximum(np.sqrt(np.maximum(d+.01,-.9)**2*(d>-.01)+(c*w)**2)-.024,0*d-1)if False else np.sqrt(d**2+(c*w)**2)-.026,s,lo),0
def s_bubbles():
    from scipy.ndimage import distance_transform_edt as edt
    P,s,lo=grid(100);inside=clay(P,.1,1.02,1.1)<0;d=None;rng=np.random.default_rng(3);L=[];D=edt(inside)*s
    for _ in range(330):
        i=np.unravel_index(D.argmax(),D.shape);r=min(D[i],.27)*rng.uniform(.82,1)
        if D[i]<.028:break
        c=P[i];L.append((c,r));D=np.minimum(D,np.maximum(np.linalg.norm(P-c,axis=-1)-r*.93,0))
    return trimesh.util.concatenate([trimesh.creation.icosphere(3,r).apply_translation(c) for c,r in L]),0
def s_lattice():
    P,s,lo=grid(230);d=clay(P,.16,1.04,1.1);k=2*np.pi/.27;x,y,z=(P[...,i]*k for i in range(3));g=np.sin(x)*np.cos(y)+np.sin(y)*np.cos(z)+np.sin(z)*np.cos(x);return mesh(np.maximum(d,abs(g)*.05-.022),s,lo),0
def s_line():
    P,s,lo=grid(N);p=V([[-.62,.03,.12],[-.66,.55,.1],[-.8,1.05,.02],[-.45,1.5,-.12],[.1,1.52,-.05],[.5,1.45,.12],[.42,1.05,.42],[.68,.95,.45],[.95,1.3,.3],[.8,1.66,.05],[1.1,1.5,-.05],[1.36,1.05,-.03],[1.45,.5,0],[1.66,.2,.02],[1.86,.42,0],[1.62,.62,-.06],[1.2,.92,-.14],[.8,.8,-.22],[.62,.4,-.22],[.55,.03,-.22]]);d=tube(P,p,.045,.045,90);return mesh(np.minimum(d,ell(P,(.93,1.3,.12),(.06,.06,.06))),s,lo),0
def s_moore():
    P,s,lo=grid(N);d=ell(P,(-.1,1.05,0),(.85,.56,.42));d=su(d,ell(P,(.8,1.42,0),(.34,.3,.24)),.5);d=su(d,tube(P,V([[.95,1.4,0],[1.35,1.2,0],[1.5,.7,0],[1.42,.2,0],[1.42,.05,0]]),.17,.13),.35);d=su(d,seg(P,(-.55,.8,0),(-.62,.02,0),.3,.22),.45);d=su(d,seg(P,(.35,.8,0),(.4,.02,0),.2,.2),.45)
    d=-su(-d,ell(P,(-.02,1.02,0),(.27,.2,1.2)),.18);return mesh(np.maximum(d,-P[...,1]),s,lo),0
def s_monolith():
    P,s,lo=grid(N);d=box(P,(-.05,.85,0),(.55,.85,.3),.12);d=-su(-d,box(P,(-.05,.2,0),(.16,.42,1),.14),.03);d=su(d,tube(P,V([[.4,1.45,0],[.95,1.4,0],[1.12,.9,0],[1.08,.12,0]]),.13,.13),.05);m=P.copy();m[...,2]=abs(m[...,2]);d=np.minimum(d,box(m,(.15,1.2,.36),(.27,.27,.03),.03));return mesh(np.maximum(d,-P[...,1]),s,lo),0
def s_totem():
    P,s,lo=grid(N,(-1,-.06,-1),(1,2.3,1));d=ell(P,(0,.42,0),(.52,.42,.52));
    for a in range(4):d=su(d,seg(P,(.38*np.cos(a*1.57+.78),.3,.38*np.sin(a*1.57+.78)),(.42*np.cos(a*1.57+.78),.08,.42*np.sin(a*1.57+.78)),.16,.17),.08)
    d=np.minimum(d,ell(P,(0,1.12,0),(.36,.36,.36)));m=P.copy();m[...,2]=abs(m[...,2]);d=np.minimum(d,ell(m,(-.02,1.15,.56),(.07,.36,.3)));d=np.minimum(d,ell(P,(0,1.52,0),(.2,.1,.2)));d=su(d,tube(P,V([[.3,1.12,0],[.62,.95,0],[.7,1.3,0],[.55,1.7,0],[.66,2.0,0]]),.12,.055),.05);return mesh(np.maximum(d,-P[...,1]),s,lo),0
def s_twist():
    P,s,lo=grid(N,(-1.35,-.06,-1.35),(2.05,2.0,1.35));a=(P[...,1]-.5)*1.25;c=np.cos(a);q=np.sin(a);Q=np.stack([P[...,0]*c+P[...,2]*q,P[...,1],-P[...,0]*q+P[...,2]*c],-1).astype(np.float32);return mesh(clay(Q,.3,.92,.9,.2)*.7,s,lo),0
def s_paper():
    P,s,lo=grid(N);k=P.copy();k[...,2]=0;d=clay(k,.1);side=np.maximum(d,abs(P[...,2])-.03);m=P.copy();m[...,2]=abs(m[...,2]);out=side
    for x in(.45,-.46):out=np.minimum(out,np.maximum(np.minimum(np.linalg.norm(np.stack([(P[...,1]-.95)/1.0,P[...,2]/1.0],-1),axis=-1)-.5,box(m,(x,.4,.3),(1,.5,.12))),abs(P[...,0]-x)-.03))
    out=np.minimum(out,np.maximum(np.linalg.norm(np.stack([(P[...,1]-1.32)/1.05,(m[...,2]-.38)],-1),axis=-1)-.36,abs(P[...,0]-.68)-.03));return mesh(np.maximum(out,-P[...,1]),s,lo),1
S='clay facet origami blocks deco balloon slices rings bubbles lattice line moore monolith totem twist paper'.split()
def one(n):
    m,flat=globals()['s_'+n]();m.apply_translation([-m.bounds.mean(0)[0],-m.bounds[0][1],-m.bounds.mean(0)[2]]);np.savez(f'{n}.npz',v=m.vertices.astype(np.float32),f=m.faces.astype(np.uint32),flat=flat);return n,len(m.faces),m.body_count if len(m.faces)<2e5 else '-'
if __name__=='__main__':
    with Pool(2) as p:
        for r in p.imap(one,sys.argv[1:] or S):print(*r,flush=True)
