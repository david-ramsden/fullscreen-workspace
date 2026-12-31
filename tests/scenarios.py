"""Drives a headless GNOME Shell and checks where windows end up.

State strings read "windows|per|workspace @active bar/nobar f=focused".
Started by run.sh, which passes the extension's UUID.
"""
import os,subprocess,sys,time
UUID=sys.argv[1]
S=os.path.dirname(os.path.abspath(__file__)); fails=0
def ev(js):
    o=subprocess.run(['gdbus','call','--session','--dest','org.gnome.Shell','--object-path','/org/gnome/Shell','--method','org.gnome.Shell.Eval',js],capture_output=True,text=True)
    return o.stdout.strip() or o.stderr.strip()
for _ in range(60):
    if ev('1+1').startswith('(true'): break
    time.sleep(.5)
else: print('shell not ready',ev('1')); sys.exit(1)
# The overview opens at startup and takes focus; wait until it's really gone
for _ in range(40):
    if 'false' in ev('Main.layoutManager._startingUp || Main.overview.visible').split(',',1)[-1]: break
    ev('Main.overview.hide()'); time.sleep(.5)
else: print('overview did not close'); sys.exit(1)
P={}
def op(n,*a): P[n]=subprocess.Popen(['python3','-I',S+'/window.py',n,*a],stderr=subprocess.DEVNULL); time.sleep(1.2)
W="global.get_window_actors().map(a=>a.meta_window).find(w=>w.title==='%s')"
def do(n,c): 
    r=ev('{const w=%s; w.%s; 0}'%(W%n,c)); time.sleep(.8)
    if not r.startswith('(true'): print('   eval',r)
def st():
    r=ev("(()=>{const m=global.workspace_manager,a=[];for(let i=0;i<m.get_n_workspaces();i++)a.push(m.get_workspace_by_index(i).list_windows().map(w=>w.title).sort().join('+'));return a.join('|')+' @'+m.get_active_workspace_index()+' '+(Main.panel.visible?'bar':'nobar')+' f='+(global.display.focus_window?.title??'-')})()")
    return r.split("'",1)[1].rsplit("'",1)[0].strip('"') if "'" in r else r
def ck(name,exp):
    global fails
    end=time.time()+2; s=st()
    while s!=exp and time.time()<end: time.sleep(.2); s=st()
    ok=s==exp; fails+=not ok; print(('PASS ' if ok else 'FAIL ')+name+': '+s+('' if ok else '   expected '+exp),flush=True)
def close(n): do(n,'delete(global.get_current_time())')
op('A'); op('B'); do('B','activate(global.get_current_time())'); ck('two windows','A+B| @0 bar f=B')
do('B','maximize(3)'); ck('maximize','A|B| @1 nobar f=B')
do('B','unmaximize(3)'); ck('unmaximize','A+B| @0 bar f=B')
do('B','make_fullscreen()'); ck('F11','A|B| @1 nobar f=B')
do('B','unmake_fullscreen()'); ck('leave F11','A+B| @0 bar f=B')
do('B','maximize(3)'); do('B','make_fullscreen()'); do('B','unmake_fullscreen()'); ck('F11 while maximized','A|B| @1 nobar f=B')
do('B','minimize()'); s=st(); print('INFO minimized: '+s); do('B','unminimize()'); do('B','activate(global.get_current_time())'); ck('restore from minimized','A|B| @1 nobar f=B')
close('B'); ck('close goes back','A| @0 bar f=A')
do('A','maximize(3)'); ck('alone stays put','A| @0 nobar f=A'); do('A','unmaximize(3)'); ck('alone restore','A| @0 bar f=A')
op('C'); op('D'); do('C','maximize(3)'); ck('C max','A+D|C| @1 nobar f=C')
ev('global.workspace_manager.get_workspace_by_index(0).activate(global.get_current_time())'); time.sleep(1); do('D','activate(global.get_current_time())')
do('D','maximize(3)'); ck('new one is next to origin','A|D|C| @1 nobar f=D')
ev('global.workspace_manager.get_workspace_by_index(2).activate(global.get_current_time())'); time.sleep(1)
do('C','unmaximize(3)'); ck('C returns to origin after reorder','A+C|D| @0 bar f=C')
close('D'); ck('closing on another workspace does not move you','A+C| @0 bar f=C')
do('C','maximize(3)')
ev("Main.extensionManager.lookup('"+UUID+"').stateObj.disable()"); time.sleep(.5); ck('disabled (as on lock)','A|C| @1 bar f=C')
ev("Main.extensionManager.lookup('"+UUID+"').stateObj.enable()"); time.sleep(1.5); ck('enabled again (unlock)','A|C| @1 nobar f=C')
do('C','unmaximize(3)'); ck('still remembers origin','A+C| @0 bar f=C')
do('C','maximize(3)'); close('A'); print('INFO origin emptied: '+st()); do('C','unmaximize(3)'); ck('origin gone','C| @0 bar f=C')
op('E','max'); ck('opens maximized','C|E| @1 nobar f=E'); close('E'); ck('close it','C| @0 bar f=C')
for p in P.values(): p.terminate()
print('FAILURES',fails)
sys.exit(fails>0)
