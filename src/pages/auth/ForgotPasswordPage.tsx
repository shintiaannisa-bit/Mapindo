import {useState,FormEvent} from 'react';
import {Link} from 'react-router-dom';
import {requestAuth} from '../../services/authService';
import {Button} from '../../components/ui/Button';
import {Input} from '../../components/ui/Input';
export function ForgotPasswordPage(){
 const [email,setEmail]=useState(''), [msg,setMsg]=useState(''), [path,setPath]=useState(''), [busy,setBusy]=useState(false);
 async function send(e:FormEvent){
  e.preventDefault();setBusy(true);setPath('');setMsg('');
  try{
   const data=await requestAuth('forgot_password',{email:email.trim()});
   setMsg(data.message || 'Check your email for reset instructions.');
   const link=data.simulatedEmail?.resetPath;
   if(link?.startsWith('/reset-password?token='))setPath(link);
  }catch(err){setMsg(err instanceof Error?err.message:'Request failed.')}
  finally{setBusy(false)}
 }
 return <main className="min-h-screen flex items-center justify-center bg-slate-100 p-5">
 <form onSubmit={send} className="bg-white rounded-2xl shadow-lg max-w-md w-full p-8 space-y-5">
 <div className="text-xs font-bold tracking-widest text-blue-900">MAPINDO AUTO REPAIR</div>
 <h1 className="text-2xl font-bold">Forgot Password?</h1>
 <p>Enter the email you used to register.</p>
 <Input label="Email" type="email" required value={email} onChange={e=>setEmail(e.target.value)}/>
 <Button type="submit" fullWidth disabled={busy}>Send Reset Link</Button>
 <p role="status">{msg}</p>
 {path&&<div className="rounded-xl bg-blue-50 p-4"><strong>Simulated Email Inbox</strong><p>Email Simulation – Demo Only</p><Link className="underline" to={path}>Reset Password</Link></div>}
 <Link className="block text-center underline" to="/login">Back to Login</Link>
 </form></main>
}
