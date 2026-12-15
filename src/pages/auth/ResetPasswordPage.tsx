import {useState,FormEvent,useEffect} from 'react';
import {Link,useSearchParams,useNavigate} from 'react-router-dom';
import {requestAuth} from '../../services/authService';
import {Button} from '../../components/ui/Button';
import {Input} from '../../components/ui/Input';
import {useAppStore} from '../../store/useAppStore';
export function ResetPasswordPage(){
 const [params]=useSearchParams(),token=params.get('token')||'',navigate=useNavigate();
 const [pw,setPw]=useState(''),[confirm,setConfirm]=useState(''),[msg,setMsg]=useState('Checking link…'),[ready,setReady]=useState(false);
 const {addToast}=useAppStore();
 useEffect(()=>{
  let active=true;setReady(false);
  requestAuth('validate_reset_token',{token}).then(r=>{
   if(active){setReady(!!r.valid);setMsg(r.valid?'':'Invalid or expired link.')}
  }).catch(()=>{if(active)setMsg('Could not verify the link. Request another email.')});
  return ()=>{active=false}
 },[token]);
 async function reset(e:FormEvent){
  e.preventDefault();
  if(pw!==confirm){setMsg('Passwords do not match.');return}
  setReady(false);
  try{
   await requestAuth('reset_password',{token,newPassword:pw,confirmPassword:confirm});
   addToast('success','Password reset successfully. Log in with your new password.');
   navigate('/login',{replace:true});
  }catch(err){setMsg(err instanceof Error?err.message:'Reset failed.');setReady(true)}
 }
 return <main className="min-h-screen flex items-center justify-center bg-slate-100 p-5">
 <form onSubmit={reset} className="bg-white rounded-2xl shadow-lg max-w-md w-full p-8 space-y-5">
 <div className="text-xs font-bold tracking-widest text-blue-900">MAPINDO AUTO REPAIR</div>
 <h1 className="text-2xl font-bold">Reset Password</h1>
 <p role="status">{msg}</p>
 <Input label="New Password" autoComplete="new-password" required minLength={6} type="password" value={pw} onChange={e=>setPw(e.target.value)}/>
 <Input label="Confirm New Password" autoComplete="new-password" required type="password" value={confirm} onChange={e=>setConfirm(e.target.value)}/>
 <Button type="submit" disabled={!ready} fullWidth>Reset Password</Button>
 <Link className="block text-center underline" to="/forgot-password">Request another link</Link>
 </form></main>
}
