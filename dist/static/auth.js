/* Server-backed local accounts. The app never stores passwords in browser storage. */
"use strict";
(()=>{
 const el=id=>document.getElementById(id);
 let registering=false,busy=false;
 const error=message=>{el("loginError").textContent=mitraTranslate(document.documentElement.lang,message,message);el("loginError").hidden=!message;};
 const L=(en,te,hi)=>mitraTranslate(document.documentElement.lang,en,te,hi);
 function translate(){
  const value=registering;
  const strings={
   loginKicker:["YOUR REPORT, MADE UNDERSTANDABLE","మీ రిపోర్ట్, సులభమైన భాషలో"],
   loginHeroDesc:["Make a complex blood report understandable in English, Telugu and Hindi, with verified measurements, spoken explanations and a Doctor Visit Card.","CBC రిపోర్ట్‌ను ఆంగ్లం, తెలుగులో అర్థం చేసుకోండి. విలువలు ధృవీకరించండి, వివరణ వినండి, డాక్టర్ కార్డ్ పొందండి."],
   loginTitle:value?["Create your account","మీ ఖాతా సృష్టించండి"]:["Welcome to ReportMitra","రిపోర్ట్ మిత్రకు స్వాగతం"],
   loginDescription:value?["Set up your private, local report workspace.","మీ ప్రైవేట్ రిపోర్ట్ ఖాతాను సృష్టించండి."]:["Sign in to your report understanding workspace.","మీ రిపోర్ట్ ఖాతాకు సైన్ ఇన్ చేయండి."],
   emailLabel:["Email address","ఇమెయిల్ చిరునామా"],passwordLabel:["Password","పాస్‌వర్డ్"],
   loginSubmit:value?["Create account","ఖాతా సృష్టించండి"]:["Sign in","సైన్ ఇన్"],
   passwordHint:["Use at least 8 characters. Email verification is not required.","కనీసం 8 అక్షరాలు ఉపయోగించండి. ఇమెయిల్ ధృవీకరణ అవసరం లేదు."],
   accountPrompt:value?["Already have an account?","ఇప్పటికే ఖాతా ఉందా?"]:["New to ReportMitra?","రిపోర్ట్ మిత్రకు కొత్తవారా?"],
   accountToggle:value?["Sign in","సైన్ ఇన్"]:["Create an account","ఖాతా సృష్టించండి"],
   privacyTitle:["Your report file stays on your device","మీ రిపోర్ట్ ఫైల్ మీ పరికరంలోనే ఉంటుంది"],
   privacyDesc:["Use your own de-identified CBC reports or try our samples. No reports are saved to your account.","వ్యక్తిగత గుర్తింపు వివరాలు తొలగించిన CBC రిపోర్ట్ లేదా నమూనా ఉపయోగించండి. రిపోర్ట్‌లు ఖాతాలో సేవ్ కావు."],
   accountNotice:["Local accounts only. No email verification or password recovery. Do not reuse an important password.","స్థానిక ఖాతాలు మాత్రమే. ఇమెయిల్ ధృవీకరణ, పాస్‌వర్డ్ పునరుద్ధరణ లేవు. ముఖ్యమైన పాస్‌వర్డ్‌ను తిరిగి ఉపయోగించవద్దు."],
   guestButton:["Continue as guest","ఖాతా లేకుండా కొనసాగండి"],
   showPassword:el("password").type==="password"?["Show","చూపండి"]:["Hide","దాచండి"]
  };
  for(const [id,pair] of Object.entries(strings)){if(el(id))el(id).textContent=L(...pair);}
  el("loginHero").innerHTML=L("Hear It.<br>See It.<br>Understand It.","వినండి.<br>చూడండి.<br>అర్థం చేసుకోండి.");
  el("password").placeholder=L("Enter your password","పాస్‌వర్డ్ నమోదు చేయండి");
 }
 function mode(value){
  registering=value;error("");el("loginForm").reset();
  el("passwordHint").hidden=!value;el("password").autocomplete=value?"new-password":"current-password";el("password").minLength=value?8:1;
  translate();
 }
 window.addEventListener("mitra-language-changed",translate);
 function showWorkspace(){
  error("");el("loginForm").reset();el("loginPane").hidden=true;el("workspaceShell").hidden=false;el("headerTools").hidden=false;
  window.scrollTo({top:0,behavior:"instant"});
 }
 function showLogin(){
  el("loginPane").hidden=false;el("workspaceShell").hidden=true;el("headerTools").hidden=true;
  mode(false);window.scrollTo({top:0,behavior:"instant"});
 }
 async function request(url,body){
  const opt={cache:"no-store"};
  if(body!==undefined){opt.method="POST";opt.headers={"Content-Type":"application/json"};opt.body=JSON.stringify(body);}
  const response=await fetch(url,opt);
  if(response.status===404)throw Error("Start the Python server using START_REPORTMITRA.bat. The static HTTP server does not support accounts.");
  let data;
  try{data=await response.json();}catch{throw Error("Cannot reach account server. Check that the Python server is running.");}
  if(!response.ok)throw Error(typeof data.detail==="string"?data.detail:"Check your email and password and try again.");
  return data;
 }
 el("loginForm").addEventListener("submit",async event=>{
  event.preventDefault();if(busy)return;busy=true;error("");
  el("loginSubmit").disabled=true;el("accountToggle").disabled=true;
  try{
   await request("/api/account/"+(registering?"register":"login"),{email:el("email").value,password:el("password").value});
   showWorkspace();
  }catch(e){error(e.message||"Cannot connect to the account server.");}
  finally{busy=false;el("loginSubmit").disabled=false;el("accountToggle").disabled=false;el("password").value="";}
 });
 el("guestButton").onclick=async()=>{
  if(busy)return;busy=true;error("");el("guestButton").disabled=true;
  try{await request("/api/account/guest",{});showWorkspace();}
  catch(e){error(e.message);}
  finally{busy=false;el("guestButton").disabled=false;}
 };
 el("accountToggle").onclick=()=>{if(!busy)mode(!registering);};
 el("showPassword").onclick=()=>{const input=el("password");input.type=input.type==="password"?"text":"password";el("showPassword").textContent=input.type==="password"?L("Show","చూపండి"):L("Hide","దాచండి");};
 el("signout").onclick=async()=>{
  if(busy)return;busy=true;el("signout").disabled=true;
  reset(true);
  try{await request("/api/account/logout",{});showLogin();}
  catch(e){toast("Could not sign out. Please reconnect and retry.");}
  finally{busy=false;el("signout").disabled=false;}
 };
 showLogin();
 request("/api/account/me").then(()=>showWorkspace()).catch(e=>{
  if(!e.message.includes("Please sign in"))error(e.message);
 });
})();
