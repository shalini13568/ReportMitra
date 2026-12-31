/* Educational CBC knowledge. Draft translations/content require clinician and native-speaker review.
 * References: https://medlineplus.gov/lab-tests/complete-blood-count-cbc/
 * https://medlineplus.gov/ency/article/003642.htm
 * Never infer a disease or substitute an external reference interval. */
"use strict";
const CBC_KNOWLEDGE = {
 hb:{
  en:["Hemoglobin","It carries oxygen in your red blood cells.","A lower result may affect oxygen delivery. There are several possible reasons, including iron deficiency.","A higher result can occur for several reasons, including dehydration."],
  te:["హీమోగ్లోబిన్","ఎర్ర రక్తకణాల్లో ఉండే ఇది శరీరానికి ఆక్సిజన్ అందిస్తుంది.","ఇది తక్కువగా ఉంటే శరీరానికి ఆక్సిజన్ అందడం తగ్గవచ్చు. ఇనుము లోపం సహా అనేక కారణాలు ఉండవచ్చు.","ఇది ఎక్కువగా ఉండటానికి శరీరంలో నీరు తగ్గడం సహా అనేక కారణాలు ఉండవచ్చు."],
  hi:["हीमोग्लोबिन","यह लाल रक्त कोशिकाओं में रहता है और शरीर तक ऑक्सीजन पहुँचाता है।","कम मात्रा से शरीर तक ऑक्सीजन पहुँचने पर असर पड़ सकता है। आयरन की कमी सहित कई कारण हो सकते हैं।","ज़्यादा मात्रा के कई कारण हो सकते हैं, जैसे शरीर में पानी की कमी।"]
 },
 rbc:{
  en:["Red blood cells (RBC)","These cells carry oxygen around your body.","Fewer red cells can affect oxygen delivery. Your doctor may check hemoglobin and other results.","More red cells can occur for several reasons, including dehydration."],
  te:["ఎర్ర రక్తకణాలు (RBC)","ఇవి శరీరంలోని భాగాలకు ఆక్సిజన్ తీసుకెళ్తాయి.","ఇవి తక్కువగా ఉంటే ఆక్సిజన్ అందడంపై ప్రభావం పడవచ్చు. హీమోగ్లోబిన్ వంటి ఇతర విలువలను వైద్యుడు పరిశీలించవచ్చు.","ఇవి ఎక్కువగా ఉండటానికి శరీరంలో నీరు తగ్గడం సహా అనేక కారణాలు ఉండవచ్చు."],
  hi:["लाल रक्त कोशिकाएँ (RBC)","ये कोशिकाएँ शरीर के हिस्सों तक ऑक्सीजन ले जाती हैं।","इनकी संख्या कम होने से ऑक्सीजन पहुँचने पर असर पड़ सकता है। डॉक्टर हीमोग्लोबिन और दूसरे परिणाम देख सकते हैं।","इनकी संख्या बढ़ने के कई कारण हो सकते हैं, जैसे शरीर में पानी की कमी।"]
 },
 wbc:{
  en:["White blood cells (WBC)","These cells help protect you from infections.","A low count may affect your body's ability to fight infections.","A high count may occur with an infection or other causes, including some medicines."],
  te:["తెల్ల రక్తకణాలు (WBC)","ఇవి ఇన్ఫెక్షన్ల నుంచి శరీరాన్ని రక్షించడంలో సహాయపడతాయి.","ఇవి తక్కువగా ఉంటే ఇన్ఫెక్షన్లను ఎదుర్కొనే శక్తిపై ప్రభావం పడవచ్చు.","ఇన్ఫెక్షన్ లేదా కొన్ని మందులు వంటి ఇతర కారణాల వల్ల ఇవి ఎక్కువగా ఉండవచ్చు."],
  hi:["सफेद रक्त कोशिकाएँ (WBC)","ये शरीर को संक्रमण से बचाने में मदद करती हैं।","कम संख्या से संक्रमण से लड़ने की क्षमता पर असर पड़ सकता है।","संक्रमण या कुछ दवाओं जैसे दूसरे कारणों से इनकी संख्या बढ़ सकती है।"]
 },
 plt:{
  en:["Platelets","These help your blood clot and stop bleeding.","A low platelet count may increase the chance of bleeding.","A high count can have several causes. Your doctor considers other findings to assess it."],
  te:["ప్లేట్‌లెట్లు","రక్తం గడ్డకట్టి రక్తస్రావం ఆగడానికి ఇవి సహాయపడతాయి.","ఇవి తక్కువగా ఉంటే రక్తస్రావం అయ్యే అవకాశం పెరగవచ్చు.","ఇవి ఎక్కువగా ఉండటానికి అనేక కారణాలు ఉండవచ్చు. వైద్యుడు ఇతర ఫలితాలను కూడా పరిశీలిస్తారు."],
  hi:["प्लेटलेट्स","ये खून का थक्का बनने और रक्तस्राव रुकने में मदद करते हैं।","कम प्लेटलेट्स से रक्तस्राव का जोखिम बढ़ सकता है।","अधिक प्लेटलेट्स के कई कारण हो सकते हैं। डॉक्टर दूसरे परिणाम भी देखकर समझते हैं।"]
 },
 hct:{
  en:["Hematocrit","This measures how much of your blood is made up of red cells.","A low result means red cells occupy a smaller share of your blood than expected by this lab.","A high result means red cells occupy a larger share; dehydration is one possible reason."],
  te:["హీమటోక్రిట్","రక్తంలో ఎర్ర రక్తకణాలు ఎంత భాగం ఉన్నాయో ఇది చూపిస్తుంది.","ఈ ల్యాబ్ పరిధితో పోలిస్తే రక్తంలో ఎర్ర రక్తకణాల భాగం తక్కువగా ఉంది.","రక్తంలో ఎర్ర రక్తకణాల భాగం ఎక్కువగా ఉంది. శరీరంలో నీరు తగ్గడం ఒక కారణం కావచ్చు."],
  hi:["हीमैटोक्रिट","यह बताता है कि आपके खून का कितना हिस्सा लाल रक्त कोशिकाओं से बना है।","इस लैब की सीमा के अनुसार लाल कोशिकाओं का हिस्सा कम है।","लाल कोशिकाओं का हिस्सा ज़्यादा है। शरीर में पानी की कमी एक संभावित कारण है।"]
 },
 mcv:{
  en:["MCV","This measures the average size of your red blood cells.","Your red cells are smaller on average than this lab expects. Other red cell results provide context.","Your red cells are larger on average than this lab expects. Other red cell results provide context."],
  te:["ఎంసీవీ (MCV)","ఎర్ర రక్తకణాల సగటు పరిమాణాన్ని ఇది చూపిస్తుంది.","ఈ ల్యాబ్ పరిధితో పోలిస్తే ఎర్ర రక్తకణాలు సగటున చిన్నగా ఉన్నాయి. ఇతర విలువలతో కలిపి చూడాలి.","ఈ ల్యాబ్ పరిధితో పోలిస్తే ఎర్ర రక్తకణాలు సగటున పెద్దగా ఉన్నాయి. ఇతర విలువలతో కలిపి చూడాలి."],
  hi:["एमसीवी (MCV)","यह लाल रक्त कोशिकाओं का औसत आकार बताता है।","इस लैब की सीमा के अनुसार लाल कोशिकाएँ औसतन छोटी हैं। अन्य परिणाम भी देखना ज़रूरी है।","इस लैब की सीमा के अनुसार लाल कोशिकाएँ औसतन बड़ी हैं। अन्य परिणाम भी देखना ज़रूरी है।"]
 }
};
const CBC_COPY={
 en:{head:["What is it?","Your result","Why it matters","Next step"],status:{below:"below",within:"within",above:"above"},within:"This result falls in the printed interval, but it does not rule out health problems.",next:"Discuss this result and other findings with your doctor. This is not a diagnosis.",result:(v,u,l,h,s)=>`Your verified value is ${v} ${u}, ${s} the lab's printed range of ${l} to ${h} ${u}.`},
 te:{head:["ఇది ఏమిటి?","మీ ఫలితం","ఇది ఎందుకు ముఖ్యం?","తర్వాత ఏం చేయాలి?"],status:{below:"కంటే తక్కువ",within:"లో ఉంది",above:"కంటే ఎక్కువ"},within:"ఈ విలువ ముద్రించిన పరిధిలో ఉంది. అయినా ఆరోగ్య సమస్యలు లేవని నిర్ధారించలేం.",next:"ఈ విలువను ఇతర ఫలితాలతో కలిపి వైద్యుడితో చర్చించండి. ఇది వైద్య నిర్ధారణ కాదు.",result:(v,u,l,h,s)=>`మీరు సరిచూసిన విలువ ${v} ${u}. ల్యాబ్ పరిధి ${l} నుంచి ${h} ${u} ${s}.`},
 hi:{head:["यह क्या है?","आपका परिणाम","यह क्यों महत्वपूर्ण है?","आगे क्या करें?"],status:{below:"से कम",within:"के अंदर",above:"से ज़्यादा"},within:"यह परिणाम रिपोर्ट की दी गई सीमा में है, लेकिन इससे सभी स्वास्थ्य समस्याएँ खारिज नहीं होतीं।",next:"इस परिणाम और अन्य जाँचों के बारे में डॉक्टर से बात करें। यह बीमारी की पुष्टि नहीं है।",result:(v,u,l,h,s)=>`आपका जाँचा हुआ परिणाम ${v} ${u} है, जो लैब की दी गई सीमा ${l} से ${h} ${u} ${s} है।`}
};
function cbcExplanation(row,lang){
 if(!row || row.verified!==true || !Object.hasOwn(CBC_KNOWLEDGE,row.id) || !Object.hasOwn(CBC_COPY,lang)) throw Error("A verified CBC result and supported language are required.");
 const status=compareCBC(row); // recompute from the verified value, unit and printed interval
 const d=CBC_KNOWLEDGE[row.id][lang], c=CBC_COPY[lang];
 const text=[d[1],c.result(row.value,row.unit,row.low,row.high,c.status[status]),status==="within"?c.within:d[status==="below"?2:3],c.next];
 return c.head.map((heading,i)=>({heading,text:text[i]}));
}
