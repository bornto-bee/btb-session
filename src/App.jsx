import { useState, useEffect } from "react";

// ─── CONFIG ───
const ADMIN_CODE = "bee2024";
const C = {
  bg: "#0f1923", card: "rgba(255,255,255,0.04)", border: "rgba(255,255,255,0.08)",
  accent: "#2a6496", accent2: "#1a8a6e", text: "#fff", sub: "#7a9ab5", dim: "#3a5a70",
};

// ─── STYLES (+20% ทุก font/spacing) ───
const card = { background: C.card, border: `1px solid ${C.border}`, borderRadius: 24, padding: "34px 30px", backdropFilter: "blur(10px)" };
const input = { width: "100%", background: "rgba(255,255,255,0.05)", border: `1px solid ${C.border}`, borderRadius: 12, color: "#fff", fontSize: 17, padding: "15px 18px", fontFamily: "sans-serif", outline: "none", boxSizing: "border-box", lineHeight: 1.5 };
const primaryBtn = (disabled = false) => ({
  background: disabled ? "rgba(255,255,255,0.05)" : `linear-gradient(135deg,${C.accent},${C.accent2})`,
  border: "none", borderRadius: 12, padding: "14px 26px",
  color: disabled ? C.dim : "#fff", fontSize: 16, fontFamily: "sans-serif",
  fontWeight: 600, cursor: disabled ? "default" : "pointer",
});
const ghostBtn = (danger = false) => ({
  background: "transparent", border: `1px solid ${danger ? "rgba(224,112,112,0.3)" : C.border}`,
  borderRadius: 12, padding: "12px 22px", color: danger ? "#e07070" : C.sub,
  fontSize: 15, fontFamily: "sans-serif", cursor: "pointer",
});

const genBTB = (n) => `BTB-${String(n).padStart(4, "0")}`;
const genCode = () => String(Math.floor(100000 + Math.random() * 900000));
const fmtDate = (iso) => new Date(iso).toLocaleDateString("th-TH", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });

// ─── STORAGE (window.storage — cross-device) ───
async function getClients() {
  try { const r = await window.storage.get("btb_clients", true); return r ? JSON.parse(r.value) : []; } catch { return []; }
}
async function saveClients(list) { await window.storage.set("btb_clients", JSON.stringify(list), true); }
async function getSessions() {
  try { const r = await window.storage.get("btb_sessions", true); return r ? JSON.parse(r.value) : []; } catch { return []; }
}
async function saveSessions(list) { await window.storage.set("btb_sessions", JSON.stringify(list), true); }

// ─── LABELS ───
const valueLabels = { money:"ความมั่นคงทางการเงิน", time:"เวลาและอิสรภาพ", growth:"การเติบโต", family:"ครอบครัว", self:"ความเป็นตัวเอง", stability:"ความมั่นคง", purpose:"เป้าหมาย", health:"สุขภาพ" };
const goalLabels = { answer:"คำตอบชัดเจนว่าควรเลือกทางไหน", clarity:"ความชัดเจนในการมองสถานการณ์", perspective:"มุมมองใหม่ที่ยังไม่เคยคิดถึง", plan:"แผนการที่ชัดเจนสำหรับก้าวต่อไป" };
const roleLabels = { parent:"พ่อ/แม่ที่มีลูกต้องดูแล", leader:"หัวหน้าที่มีทีมรับผิดชอบ", burnout:"พนักงานที่กำลังหมดไฟ", builder:"คนที่กำลังสร้างตัวจากศูนย์", owner:"เจ้าของธุรกิจหรือ Freelance", caregiver:"ดูแลพ่อแม่หรือคนในครอบครัว", partner:"คู่รักที่ต้องคำนึงถึงอีกคน", solo:"ตัดสินใจเพื่อตัวเองล้วนๆ" };
const impactLabels = { self_only:"ตัวเองคนเดียว", family:"ครอบครัวและคนในบ้าน", team:"ทีมงานหรือลูกน้อง", colleague:"หุ้นส่วนหรือเพื่อนร่วมงาน", external:"ลูกค้าหรือคนข้างนอก" };

// ─── AI PROMPT GENERATOR ───
function generatePrompt(answers, nickname, btbId) {
  const roles = (answers.roles || []).map(r => roleLabels[r] || r).join(", ");
  const impacts = (answers.impacts || []).map(i => impactLabels[i] || i).join(", ");
  const values = (answers.values || []).map(v => valueLabels[v] || v).join(", ");
  return `คุณคือระบบวิเคราะห์การตัดสินใจสำหรับที่ปรึกษามืออาชีพ ไม่ใช่นักจิตวิทยา
วิเคราะห์อย่างตรงไปตรงมา ชี้เหตุและผล ไม่ปลอบใจ ให้ข้อมูลครบและแม่นยำ

════════════════════════════════════
ข้อมูลผู้รับคำปรึกษา (${btbId})
════════════════════════════════════
ชื่อเรียก         : ${nickname}
สถานการณ์        : ${answers.situation}
ทางเลือก A       : ${answers.optionA}
ทางเลือก B       : ${answers.optionB}
ความกังวล        : ${answers.fear}
บทบาทที่แบกรับ   : ${roles || "ไม่ระบุ"}
ผู้ได้รับผลกระทบ  : ${impacts || "ไม่ระบุ"}
สิ่งสำคัญในชีวิต  : ${values || "ไม่ระบุ"}
สิ่งที่อยากได้จาก session : ${goalLabels[answers.goal] || answers.goal || "ไม่ระบุ"}
════════════════════════════════════

วิเคราะห์โดยคำนึงถึงบทบาทและผู้ได้รับผลกระทบเป็นหลัก
ตอบเป็นภาษาไทย ตามโครงสร้างนี้:

## บทบาทและบริบทที่ต้องคำนึงถึง
[วิเคราะห์ว่าบทบาท "${roles}" ส่งผลต่อการตัดสินใจอย่างไร และการที่ "${impacts}" ได้รับผลกระทบด้วยเพิ่มน้ำหนักให้ปัจจัยใด]

## ปัญหาที่แท้จริง
[วิเคราะห์ root cause 2-3 ประโยค โดยคำนึงถึงบทบาทที่ระบุ]

## วิเคราะห์ทางเลือก A: ${answers.optionA}
- ต้นทุนในฐานะ ${roles || "ผู้ตัดสินใจ"}: [ระบุ]
- ผลกระทบต่อ ${impacts || "ผู้เกี่ยวข้อง"}: [ระบุ]
- ผลระยะสั้น: [ระบุ]
- ผลระยะยาว: [ระบุ]
- ความเสี่ยงที่รับได้: [ระบุ]

## วิเคราะห์ทางเลือก B: ${answers.optionB}
- ต้นทุนในฐานะ ${roles || "ผู้ตัดสินใจ"}: [ระบุ]
- ผลกระทบต่อ ${impacts || "ผู้เกี่ยวข้อง"}: [ระบุ]
- ผลระยะสั้น: [ระบุ]
- ผลระยะยาว: [ระบุ]
- ความเสี่ยงที่รับได้: [ระบุ]

## Decision Matrix (คะแนนเต็ม 10)
[สร้างตารางเปรียบเทียบ 4 มิติ ให้คะแนน A และ B พร้อมเหตุผลสั้นๆ]
| มิติ | ทางเลือก A | ทางเลือก B |
|------|-----------|-----------|
| ความคุ้มค่าเวลา/แรงกาย | /10 | /10 |
| การลดความเสี่ยง | /10 | /10 |
| ความสอดคล้องกับ "${values}" | /10 | /10 |
| ศักยภาพการเติบโตระยะยาว | /10 | /10 |
| รวม | /40 | /40 |
[วิเคราะห์สรุปสั้นๆ ว่าในเชิงตัวเลข ทางเลือกใดได้เปรียบในแง่ไหน]

## Blind Spots
[2-3 สิ่งที่ยังไม่ได้คิดถึง โดยเฉพาะที่เกี่ยวกับบทบาทที่แบกรับ]

## Pattern ที่น่าสังเกต
[ความเชื่อหรือความกลัวที่ซ่อนอยู่]

## คำถามแนะนำสำหรับ Session
[3 คำถามสำคัญที่ควรถามนำร่องใน Session จริง]

ห้ามสรุปว่าควรเลือกทางไหน นั่นเป็นหน้าที่ของที่ปรึกษา`;
}

// ─── SMALL COMPONENTS ───
function Lbl({ text }) {
  return <p style={{ color: C.sub, fontSize: 14, margin: "0 0 8px", fontFamily: "sans-serif", letterSpacing: 0.5 }}>{text}</p>;
}
function Tag({ children, color = C.accent }) {
  return <span style={{ background: `${color}22`, border: `1px solid ${color}44`, borderRadius: 8, padding: "3px 12px", color, fontSize: 13, fontFamily: "sans-serif" }}>{children}</span>;
}
function SecTitle({ icon, text, sub }) {
  return <div style={{ marginBottom: 24 }}>
    <h2 style={{ color: "#fff", fontSize: 24, margin: "0 0 6px", fontWeight: 400 }}>{icon} {text}</h2>
    {sub && <p style={{ color: C.sub, fontSize: 15, margin: 0, fontFamily: "sans-serif" }}>{sub}</p>}
  </div>;
}
function Header() {
  return <div style={{ display: "inline-block", background: `linear-gradient(135deg,${C.accent},${C.accent2})`, borderRadius: 40, padding: "6px 22px", marginBottom: 16 }}>
    <span style={{ color: "#fff", fontSize: 11, letterSpacing: 3, fontFamily: "sans-serif", fontWeight: 700 }}>BORN TO BEE</span>
  </div>;
}

// ─── FORM STEPS ───
const steps = [
  { id:1, label:"สถานการณ์", title:"บอกเล่าสถานการณ์ของคุณ", subtitle:"เกิดอะไรขึ้น บริบทรอบข้างเป็นอย่างไร และอะไรทำให้คุณต้องตัดสินใจตอนนี้", type:"textarea", placeholder:"กรุณากรอกสถานการณ์ที่กำลังเผชิญอยู่...", key:"situation" },
  { id:2, label:"ทางเลือก", title:"ทางเลือกที่คุณมีอยู่คืออะไร", subtitle:"ระบุทางเลือกที่กำลังพิจารณาอย่างน้อย 2 ทาง", type:"dual", placeholderA:"อธิบายทางเลือก A", placeholderB:"อธิบายทางเลือก B", keyA:"optionA", keyB:"optionB" },
  { id:3, label:"ความกังวล", title:"สิ่งที่กลัวหรือกังวลที่สุดคืออะไร", subtitle:"ถ้าตัดสินใจผิดพลาด จะเกิดอะไรขึ้น และอะไรที่ทำให้ยังลังเลอยู่", type:"textarea", placeholder:"ระบุความกังวลหรือความเสี่ยงที่กังวล...", key:"fear" },
  { id:4, label:"บทบาท", title:"คุณกำลังแบกบทบาทอะไรอยู่", subtitle:"เลือกบทบาทที่มีน้ำหนักมากที่สุดในการตัดสินใจครั้งนี้ — เลือกได้มากกว่า 1 ข้อ", type:"multi", key:"roles",
    options:[{value:"parent",label:"👨‍👩‍👧 พ่อ/แม่ที่มีลูกต้องดูแล"},{value:"leader",label:"👔 หัวหน้าที่มีทีมรับผิดชอบ"},{value:"burnout",label:"🪫 พนักงานที่กำลังหมดไฟ"},{value:"builder",label:"🔨 คนที่กำลังสร้างตัวจากศูนย์"},{value:"owner",label:"🏢 เจ้าของธุรกิจหรือ Freelance"},{value:"caregiver",label:"🫂 ดูแลพ่อแม่หรือคนในครอบครัว"},{value:"partner",label:"💑 คู่รักที่ต้องคำนึงถึงอีกคน"},{value:"solo",label:"🙋 ตัดสินใจเพื่อตัวเองล้วนๆ"}]
  },
  { id:5, label:"ผลกระทบ", title:"ใครได้รับผลกระทบจากการตัดสินใจนี้", subtitle:"นอกจากตัวคุณเอง ยังมีใครอีกที่ต้องคำนึงถึง — เลือกได้มากกว่า 1 ข้อ", type:"multi", key:"impacts",
    options:[{value:"self_only",label:"🙋 ตัวเองคนเดียว ไม่กระทบใคร"},{value:"family",label:"🏠 ครอบครัวและคนในบ้าน"},{value:"team",label:"👥 ทีมงานหรือลูกน้อง"},{value:"colleague",label:"🤝 หุ้นส่วนหรือเพื่อนร่วมงาน"},{value:"external",label:"🌐 ลูกค้าหรือคนข้างนอก"}]
  },
  { id:6, label:"สิ่งสำคัญ", title:"สิ่งสำคัญที่สุดในชีวิตตอนนี้", subtitle:"เลือกได้มากกว่าหนึ่งข้อ สิ่งเหล่านี้ช่วยให้มองเห็นค่านิยมหลักของคุณได้ชัดขึ้น", type:"multi", key:"values",
    options:[{value:"money",label:"💰 ความมั่นคงทางการเงิน"},{value:"time",label:"⏰ เวลาและอิสรภาพ"},{value:"growth",label:"📈 การเติบโตในสายงาน"},{value:"family",label:"👨‍👩‍👧 ครอบครัวและคนรัก"},{value:"self",label:"✨ ความเป็นตัวเอง"},{value:"stability",label:"🏠 ความมั่นคง"},{value:"purpose",label:"🎯 ความหมายและเป้าหมาย"},{value:"health",label:"💚 สุขภาพ"}]
  },
  { id:7, label:"เป้าหมาย", title:"อยากได้อะไรจาก Session นี้", subtitle:"บอกให้ชัดว่าคุณอยากออกจาก Session นี้ด้วยสิ่งใดมากที่สุด", type:"choice", key:"goal",
    options:[{value:"answer",label:"🎯 คำตอบชัดเจนว่าควรเลือกทางไหน"},{value:"clarity",label:"💡 ความชัดเจนในการมองสถานการณ์"},{value:"perspective",label:"🔭 มุมมองใหม่ที่ยังไม่เคยคิดถึง"},{value:"plan",label:"📋 แผนการที่ชัดเจนสำหรับก้าวต่อไป"}]
  },
];

// ─── LOGIN ───
function LoginScreen({ onLogin }) {
  const [btb, setBtb] = useState(""); const [code, setCode] = useState("");
  const [err, setErr] = useState(""); const [loading, setLoading] = useState(false);

  const doLogin = async () => {
    if (!btb || !code) return; setLoading(true); setErr("");
    try {
      const clients = await getClients();
      const found = clients.find(c => c.btbId.toLowerCase() === btb.trim().toLowerCase() && c.code === code.trim());
      if (!found) { setErr("รหัสไม่ถูกต้อง กรุณาตรวจสอบอีกครั้งค่ะ"); }
      else if (found.isUsed) { setErr("รหัสนี้ถูกใช้งานไปแล้ว ไม่สามารถเข้าซ้ำได้ค่ะ"); }
      else { onLogin(found); }
    } catch { setErr("เกิดข้อผิดพลาด กรุณาลองใหม่ค่ะ"); }
    setLoading(false);
  };

  return (
    <div style={{ maxWidth: 420, width: "100%" }}>
      <div style={{ textAlign: "center", marginBottom: 32 }}>
        <Header />
        <h1 style={{ color: "#fff", fontSize: 26, margin: "0 0 8px", fontWeight: 400 }}>เข้าสู่ระบบ</h1>
        <p style={{ color: C.sub, fontSize: 15, margin: 0, fontFamily: "sans-serif" }}>ใช้รหัสที่ได้รับจากบีเพื่อเข้าใช้งานค่ะ</p>
      </div>
      <div style={card}>
        <div style={{ marginBottom: 18 }}><Lbl text="รหัสอ้างอิง (BTB-XXXX)" /><input value={btb} onChange={e => setBtb(e.target.value.toUpperCase())} placeholder="เช่น BTB-0001" style={input} onFocus={e=>e.target.style.borderColor=C.accent} onBlur={e=>e.target.style.borderColor=C.border} /></div>
        <div style={{ marginBottom: 22 }}><Lbl text="รหัสผ่าน 6 หลัก" /><input type="password" value={code} onChange={e => setCode(e.target.value)} placeholder="xxxxxx" maxLength={6} style={input} onKeyDown={e => e.key === "Enter" && doLogin()} onFocus={e=>e.target.style.borderColor=C.accent} onBlur={e=>e.target.style.borderColor=C.border} /></div>
        {err && <p style={{ color: "#e07070", fontSize: 14, fontFamily: "sans-serif", textAlign: "center", margin: "0 0 14px", lineHeight: 1.5 }}>{err}</p>}
        <button onClick={doLogin} disabled={!btb || !code || loading} style={{ ...primaryBtn(!btb || !code || loading), width: "100%", padding: "15px" }}>
          {loading ? "กำลังตรวจสอบ..." : "เข้าสู่ระบบ →"}
        </button>
        <p style={{ color: C.dim, fontSize: 13, fontFamily: "sans-serif", textAlign: "center", marginTop: 16, lineHeight: 1.6 }}>🔒 ข้อมูลทั้งหมดเป็นความลับ เก็บด้วยรหัสอ้างอิง ไม่เก็บชื่อจริง</p>
      </div>
    </div>
  );
}

// ─── NICKNAME ───
function NicknameScreen({ client, onConfirm }) {
  const [nick, setNick] = useState("");
  return (
    <div style={{ maxWidth: 420, width: "100%" }}>
      <div style={card}>
        <SecTitle icon="✨" text="ยินดีต้อนรับค่ะ" sub={`รหัสอ้างอิงของคุณคือ ${client.btbId}`} />
        <p style={{ color: C.sub, fontSize: 15, fontFamily: "sans-serif", lineHeight: 1.8, marginBottom: 24 }}>
          ตั้งชื่อเรียกที่อยากให้บีเรียกคุณใน Session นี้ ตั้งอะไรก็ได้ค่ะ ระบบจะไม่เก็บชื่อนี้เป็นข้อมูลหลัก
        </p>
        <Lbl text="ชื่อเรียก (ตั้งอะไรก็ได้)" />
        <input value={nick} onChange={e => setNick(e.target.value)} placeholder="เช่น แมว, โจ, A" style={{ ...input, marginBottom: 22 }} onFocus={e=>e.target.style.borderColor=C.accent} onBlur={e=>e.target.style.borderColor=C.border} />
        <button onClick={() => nick.trim() && onConfirm(nick.trim())} disabled={!nick.trim()} style={{ ...primaryBtn(!nick.trim()), width: "100%", padding: "15px" }}>
          เริ่ม Pre-Session Form →
        </button>
      </div>
    </div>
  );
}

// ─── FORM ───
function PreSessionForm({ client, nickname, onSubmitted }) {
  const [cur, setCur] = useState(0);
  const [ans, setAns] = useState({ situation:"", optionA:"", optionB:"", fear:"", roles:[], impacts:[], values:[], goal:"" });
  const [loading, setLoading] = useState(false);
  const step = steps[cur];
  const upd = (k, v) => setAns(p => ({ ...p, [k]: v }));
  const tog = (k, v) => setAns(p => ({ ...p, [k]: p[k].includes(v) ? p[k].filter(x=>x!==v) : [...p[k], v] }));
  const ok = () => {
    if (!step) return false;
    if (step.type==="textarea") return ans[step.key]?.trim().length > 2;
    if (step.type==="dual") return ans[step.keyA]?.trim() && ans[step.keyB]?.trim();
    if (step.type==="multi") return ans[step.key]?.length > 0;
    if (step.type==="choice") return !!ans[step.key];
    return true;
  };
  const isLast = cur === steps.length - 1;

  const submit = async () => {
    if (!ok()) return; setLoading(true);
    try {
      const promptText = generatePrompt(ans, nickname, client.btbId);
      const record = { id: Date.now(), btbId: client.btbId, nickname, submittedAt: new Date().toISOString(), answers: ans, promptText, status: "new" };
      const sessions = await getSessions(); sessions.unshift(record); await saveSessions(sessions);
      // Single-use lock
      const clients = await getClients();
      await saveClients(clients.map(c => c.btbId === client.btbId ? { ...c, isUsed: true } : c));
      onSubmitted(record);
    } catch (e) { alert("เกิดข้อผิดพลาด กรุณาลองใหม่ค่ะ"); }
    setLoading(false);
  };

  const selStyle = (sel) => ({ background: sel?"rgba(42,100,150,0.35)":C.card, border: sel?`1px solid ${C.accent}`:`1px solid ${C.border}`, borderRadius: 12, padding: "15px 14px", color: sel?"#fff":C.sub, fontSize: 15, fontFamily: "sans-serif", cursor: "pointer", textAlign: "left", transition: "all 0.15s" });

  return (
    <div style={{ width: "100%", maxWidth: 660 }}>
      <div style={{ textAlign: "center", marginBottom: 26 }}>
        <p style={{ color: C.sub, fontSize: 15, fontFamily: "sans-serif", margin: 0 }}>
          สวัสดีค่ะ <strong style={{ color: "#fff" }}>{nickname}</strong> · {client.btbId} · ขั้นตอน {cur+1}/{steps.length}
        </p>
      </div>

      {/* Progress */}
      <div style={{ display: "flex", gap: 6, marginBottom: 30 }}>
        {steps.map((s, i) => (
          <div key={i} style={{ flex: 1 }}>
            <div style={{ height: 6, borderRadius: 3, background: i<cur?`linear-gradient(90deg,${C.accent},${C.accent2})`:i===cur?"rgba(42,100,150,0.8)":"rgba(255,255,255,0.06)" }} />
            <p style={{ color: i===cur?"#fff":i<cur?C.sub:C.dim, fontSize: 13, fontWeight: i===cur?"600":"400", fontFamily: "sans-serif", margin: "7px 0 0", textAlign: "center" }}>{s.label}</p>
          </div>
        ))}
      </div>

      <div style={card}>
        <h2 style={{ color: "#fff", fontSize: 23, margin: "0 0 10px", fontWeight: 400 }}>{step.title}</h2>
        <p style={{ color: C.sub, fontSize: 15, margin: "0 0 26px", lineHeight: 1.7, fontFamily: "sans-serif" }}>{step.subtitle}</p>

        {step.type === "textarea" && (
          <textarea value={ans[step.key]} onChange={e => upd(step.key, e.target.value)} placeholder={step.placeholder} rows={6}
            style={{ ...input, lineHeight: 1.8, resize: "vertical" }}
            onFocus={e=>e.target.style.borderColor=C.accent} onBlur={e=>e.target.style.borderColor=C.border} />
        )}
        {step.type === "dual" && (
          <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
            {[[step.keyA, step.placeholderA, "ทางเลือก A"], [step.keyB, step.placeholderB, "ทางเลือก B"]].map(([k,ph,lb]) => (
              <div key={k}><Lbl text={lb} /><textarea value={ans[k]} onChange={e => upd(k, e.target.value)} placeholder={ph} rows={4}
                style={{ ...input, lineHeight: 1.7, resize: "none" }}
                onFocus={e=>e.target.style.borderColor=C.accent} onBlur={e=>e.target.style.borderColor=C.border} /></div>
            ))}
          </div>
        )}
        {step.type === "multi" && (
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
            {step.options.map(opt => {
              const sel = ans[step.key].includes(opt.value);
              return <button key={opt.value} onClick={() => tog(step.key, opt.value)} style={selStyle(sel)}>{opt.label}</button>;
            })}
          </div>
        )}
        {step.type === "choice" && (
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            {step.options.map(opt => {
              const sel = ans[step.key] === opt.value;
              return <button key={opt.value} onClick={() => upd(step.key, opt.value)} style={selStyle(sel)}>{opt.label}</button>;
            })}
          </div>
        )}
      </div>

      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 22 }}>
        <button onClick={() => cur>0 && setCur(p=>p-1)} disabled={cur===0} style={ghostBtn()}>← ย้อนกลับ</button>
        <div style={{ display: "flex", gap: 5 }}>
          {steps.map((_,i) => <div key={i} style={{ width: i===cur?20:8, height: 8, borderRadius: 4, background: i<cur?C.accent2:i===cur?C.accent:"rgba(255,255,255,0.1)", transition: "all 0.2s" }} />)}
        </div>
        <button onClick={isLast ? submit : () => ok() && setCur(p=>p+1)} disabled={!ok()||loading} style={primaryBtn(!ok()||loading)}>
          {loading ? "⏳ กำลังบันทึก..." : isLast ? "ส่งข้อมูล ✓" : "ถัดไป →"}
        </button>
      </div>
    </div>
  );
}

// ─── THANK YOU ───
function ThankYou({ record }) {
  return (
    <div style={{ textAlign: "center", maxWidth: 460 }}>
      <div style={{ fontSize: 60, marginBottom: 20 }}>✦</div>
      <h2 style={{ color: "#fff", fontSize: 28, margin: "0 0 12px", fontWeight: 400 }}>บันทึกข้อมูลเรียบร้อยแล้วค่ะ</h2>
      <p style={{ color: C.sub, fontSize: 16, lineHeight: 1.8, margin: "0 0 28px", fontFamily: "sans-serif" }}>
        ส่งข้อมูลให้บีเรียบร้อยแล้วค่ะ<br />บีจะนำข้อมูลนี้มาช่วยเตรียมการวิเคราะห์ก่อน Session
      </p>
      <div style={{ ...card, textAlign: "left" }}>
        <p style={{ color: C.sub, fontSize: 13, margin: "0 0 16px", fontFamily: "sans-serif", letterSpacing: 2 }}>ขั้นตอนต่อไป</p>
        {["บีได้รับข้อมูล Pre-Session เรียบร้อยแล้ว","ทำการนัดหมายวันเวลาเข้า Session","เข้ากระบวนการพูดคุยให้คำปรึกษา 60 นาที","รับ Decision Summary ภายใน 24 ชั่วโมง"].map((t, i) => (
          <div key={i} style={{ display: "flex", gap: 14, alignItems: "center", marginBottom: 14 }}>
            <span style={{ background: `linear-gradient(135deg,${C.accent},${C.accent2})`, borderRadius: "50%", width: 26, height: 26, minWidth: 26, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 12, color: "#fff", fontWeight: 700 }}>{i+1}</span>
            <span style={{ color: "#a0bdd0", fontSize: 15, fontFamily: "sans-serif", lineHeight: 1.5 }}>{t}</span>
          </div>
        ))}
      </div>
      <p style={{ color: C.dim, fontSize: 13, fontFamily: "sans-serif", marginTop: 18 }}>รหัสอ้างอิง: {record.btbId}</p>
    </div>
  );
}

// ─── ADMIN DASHBOARD ───
function AdminDashboard({ onLogout }) {
  const [tab, setTab] = useState("sessions");
  const [clients, setClients] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [selected, setSelected] = useState(null);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);

  const reload = async () => { setLoading(true); setClients(await getClients()); setSessions(await getSessions()); setLoading(false); };
  useEffect(() => { reload(); }, []);

  const createClient = async () => {
    const list = await getClients();
    const id = genBTB(list.length + 1); const code = genCode();
    list.push({ btbId: id, code, isUsed: false, createdAt: new Date().toISOString() });
    await saveClients(list); setClients([...list]);
    alert(`✅ สร้างสำเร็จ!\n\nรหัสอ้างอิง : ${id}\nรหัสผ่าน  : ${code}\n\nส่งให้ลูกค้าทาง Line ได้เลยค่ะ`);
  };

  const copyPrompt = (text) => {
    navigator.clipboard.writeText(text).then(() => { setCopied(true); setTimeout(() => setCopied(false), 2500); });
  };

  const TabBtn = ({ id, label }) => (
    <button onClick={() => setTab(id)} style={{ background: tab===id?`linear-gradient(135deg,${C.accent},${C.accent2})`:"transparent", border: tab===id?"none":`1px solid ${C.border}`, borderRadius: 10, padding: "10px 20px", color: tab===id?"#fff":C.sub, fontSize: 15, fontFamily: "sans-serif", cursor: "pointer" }}>
      {label}
    </button>
  );

  return (
    <div style={{ width: "100%", maxWidth: 980 }}>
      {/* Header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
        <div>
          <h2 style={{ color: "#fff", fontSize: 22, margin: "0 0 4px", fontWeight: 400 }}>📋 Dashboard สำหรับบี</h2>
          <p style={{ color: C.sub, fontSize: 14, margin: 0, fontFamily: "sans-serif" }}>{clients.length} ลูกค้า · {sessions.length} sessions</p>
        </div>
        <div style={{ display: "flex", gap: 10 }}>
          <button onClick={reload} style={ghostBtn()}>🔄 รีเฟรช</button>
          <button onClick={createClient} style={primaryBtn()}>+ สร้างรหัสลูกค้าใหม่</button>
          <button onClick={onLogout} style={ghostBtn(true)}>🚪 ออก</button>
        </div>
      </div>

      {/* Tabs */}
      <div style={{ display: "flex", gap: 10, marginBottom: 20 }}>
        <TabBtn id="sessions" label={`📄 Sessions (${sessions.length})`} />
        <TabBtn id="clients" label={`👤 ลูกค้า (${clients.length})`} />
      </div>

      {loading ? <p style={{ color: C.sub, fontFamily: "sans-serif", textAlign: "center", padding: 50, fontSize: 16 }}>กำลังโหลด...</p> : (
        tab === "sessions" ? (
          <div style={{ display: "flex", gap: 18, minHeight: 520 }}>
            {/* List */}
            <div style={{ width: 280, minWidth: 280, display: "flex", flexDirection: "column", gap: 10, overflowY: "auto", maxHeight: 620 }}>
              {sessions.length === 0 && <div style={{ ...card, textAlign: "center", padding: 36 }}><p style={{ color: C.sub, fontSize: 15, fontFamily: "sans-serif" }}>ยังไม่มี session ค่ะ</p></div>}
              {sessions.map(s => (
                <button key={s.id} onClick={() => { setSelected(s); setCopied(false); }}
                  style={{ ...card, padding: "14px 16px", cursor: "pointer", textAlign: "left", border: selected?.id===s.id?`1px solid ${C.accent}`:`1px solid ${C.border}`, background: selected?.id===s.id?"rgba(42,100,150,0.15)":C.card, width: "100%", display: "block" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
                    <span style={{ color: "#fff", fontSize: 16, fontFamily: "sans-serif", fontWeight: 600 }}>{s.nickname}</span>
                    <Tag>{s.btbId}</Tag>
                  </div>
                  <p style={{ color: C.dim, fontSize: 13, margin: "0 0 6px", fontFamily: "sans-serif" }}>{fmtDate(s.submittedAt)}</p>
                  <div style={{ display: "flex", gap: 4, flexWrap: "wrap" }}>
                    {(s.answers.roles||[]).slice(0,2).map(r => <span key={r} style={{ color: C.accent2, fontSize: 11, fontFamily: "sans-serif" }}>{roleLabels[r]?.split(" ")[0]}</span>)}
                  </div>
                </button>
              ))}
            </div>

            {/* Detail */}
            <div style={{ flex: 1, overflowY: "auto", maxHeight: 620 }}>
              {!selected ? (
                <div style={{ ...card, height: "100%", display: "flex", alignItems: "center", justifyContent: "center", flexDirection: "column", gap: 12 }}>
                  <span style={{ fontSize: 42 }}>📋</span>
                  <p style={{ color: C.sub, fontSize: 16, fontFamily: "sans-serif" }}>เลือก session ด้านซ้ายเพื่อดูรายละเอียดค่ะ</p>
                </div>
              ) : (
                <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                  {/* Info card */}
                  <div style={card}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 18 }}>
                      <div>
                        <h3 style={{ color: "#fff", fontSize: 20, margin: "0 0 4px", fontWeight: 400 }}>คุณ{selected.nickname} · {selected.btbId}</h3>
                        <p style={{ color: C.sub, fontSize: 13, margin: 0, fontFamily: "sans-serif" }}>ส่งฟอร์มเมื่อ {fmtDate(selected.submittedAt)}</p>
                      </div>
                      {/* COPY PROMPT BUTTON */}
                      <button onClick={() => copyPrompt(selected.promptText)}
                        style={{ background: copied?`linear-gradient(135deg,${C.accent2},#166a4e)`:`linear-gradient(135deg,${C.accent},${C.accent2})`, border: "none", borderRadius: 12, padding: "12px 20px", color: "#fff", fontSize: 15, fontFamily: "sans-serif", fontWeight: 600, cursor: "pointer" }}>
                        {copied ? "✅ คัดลอกแล้ว!" : "📋 คัดลอก Prompt ไปใส่ AI"}
                      </button>
                    </div>

                    {/* Role & Impact */}
                    <div style={{ background: "rgba(42,100,150,0.1)", border: `1px solid rgba(42,100,150,0.2)`, borderRadius: 12, padding: "14px 16px", marginBottom: 14 }}>
                      <p style={{ color: "#7ab8d4", fontSize: 13, margin: "0 0 10px", fontFamily: "sans-serif", letterSpacing: 1 }}>บทบาทและผู้ได้รับผลกระทบ</p>
                      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 8 }}>
                        {(selected.answers.roles||[]).map(r => <Tag key={r}>{roleLabels[r]}</Tag>)}
                      </div>
                      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                        {(selected.answers.impacts||[]).map(i => <Tag key={i} color={C.accent2}>{impactLabels[i]}</Tag>)}
                      </div>
                    </div>

                    {/* Answer grid */}
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                      {[["สถานการณ์", selected.answers.situation], ["ทางเลือก A", selected.answers.optionA], ["ทางเลือก B", selected.answers.optionB], ["ความกังวล", selected.answers.fear]].map(([k,v]) => (
                        <div key={k} style={{ background: "rgba(0,0,0,0.2)", borderRadius: 10, padding: "12px 14px" }}>
                          <p style={{ color: C.sub, fontSize: 12, margin: "0 0 6px", fontFamily: "sans-serif", letterSpacing: 1 }}>{k}</p>
                          <p style={{ color: "#c0d8e8", fontSize: 14, margin: 0, fontFamily: "sans-serif", lineHeight: 1.6 }}>{v}</p>
                        </div>
                      ))}
                    </div>
                    <div style={{ marginTop: 12, display: "flex", gap: 8, flexWrap: "wrap" }}>
                      {(selected.answers.values||[]).map(v => <Tag key={v}>{valueLabels[v]}</Tag>)}
                      {selected.answers.goal && <Tag color={C.accent2}>{goalLabels[selected.answers.goal]}</Tag>}
                    </div>
                  </div>

                  {/* Instruction card */}
                  <div style={{ ...card, background: "rgba(42,100,150,0.08)", border: `1px solid rgba(42,100,150,0.15)` }}>
                    <p style={{ color: "#7ab8d4", fontSize: 15, margin: "0 0 10px", fontFamily: "sans-serif", fontWeight: 600 }}>📌 วิธีใช้ Prompt นี้</p>
                    <p style={{ color: C.sub, fontSize: 14, margin: 0, fontFamily: "sans-serif", lineHeight: 1.8 }}>
                      1. กดปุ่ม "คัดลอก Prompt" ด้านบน<br />
                      2. เปิด ChatGPT หรือ Claude แล้ววาง Prompt<br />
                      3. AI จะวิเคราะห์สถานการณ์พร้อม Decision Matrix<br />
                      4. นำผลมาใช้ประกอบใน Session
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>
        ) : (
          // Clients tab
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {clients.length === 0 && <div style={{ ...card, textAlign: "center", padding: 36 }}><p style={{ color: C.sub, fontSize: 15, fontFamily: "sans-serif" }}>ยังไม่มีลูกค้า กดปุ่ม "สร้างรหัสลูกค้าใหม่" ด้านบนได้เลยค่ะ</p></div>}
            {[...clients].reverse().map(c => {
              const cS = sessions.filter(s => s.btbId === c.btbId);
              return (
                <div key={c.btbId} style={{ ...card, display: "flex", justifyContent: "space-between", alignItems: "center", padding: "18px 24px" }}>
                  <div>
                    <div style={{ display: "flex", gap: 10, alignItems: "center", marginBottom: 6 }}>
                      <Tag>{c.btbId}</Tag>
                      {cS.length > 0 && <Tag color={C.accent2}>{cS.length} session</Tag>}
                      {c.isUsed && <span style={{ background: "rgba(224,112,112,0.12)", color: "#e07070", fontSize: 12, padding: "3px 10px", borderRadius: 6, fontFamily: "sans-serif", border: "1px solid rgba(224,112,112,0.2)" }}>ใช้แล้ว</span>}
                    </div>
                    <p style={{ color: C.sub, fontSize: 13, margin: 0, fontFamily: "sans-serif" }}>สร้างเมื่อ {fmtDate(c.createdAt)}</p>
                  </div>
                  <div style={{ textAlign: "right" }}>
                    <p style={{ color: C.dim, fontSize: 13, margin: "0 0 4px", fontFamily: "sans-serif" }}>รหัสผ่าน</p>
                    <code style={{ color: "#7ab8d4", fontSize: 20, fontFamily: "monospace", fontWeight: 700, letterSpacing: 3 }}>{c.code}</code>
                  </div>
                </div>
              );
            })}
          </div>
        )
      )}
    </div>
  );
}

// ─── MAIN ───
export default function App() {
  const [screen, setScreen] = useState("home");
  const [client, setClient] = useState(null);
  const [nickname, setNickname] = useState("");
  const [submitted, setSubmitted] = useState(null);
  const [adminCode, setAdminCode] = useState("");
  const [adminErr, setAdminErr] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);

  const reset = () => { setScreen("home"); setClient(null); setNickname(""); setSubmitted(null); setIsAdmin(false); setAdminCode(""); setAdminErr(false); };
  const verifyAdmin = () => { if (adminCode === ADMIN_CODE) { setIsAdmin(true); setAdminErr(false); } else setAdminErr(true); };

  return (
    <div style={{ minHeight: "100vh", background: `linear-gradient(135deg,${C.bg} 0%,#1a2d3d 50%,${C.bg} 100%)`, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: "28px 20px", position: "relative" }}>
      <div style={{ position: "absolute", inset: 0, backgroundImage: "radial-gradient(circle at 20% 20%,rgba(42,100,150,0.12) 0%,transparent 50%),radial-gradient(circle at 80% 80%,rgba(26,138,110,0.08) 0%,transparent 50%)", pointerEvents: "none" }} />

      <div style={{ position: "relative", zIndex: 1, width: "100%", display: "flex", flexDirection: "column", alignItems: "center" }}>

        {screen === "home" && (
          <div style={{ textAlign: "center", maxWidth: 460 }}>
            <Header />
            <h1 style={{ color: "#fff", fontSize: 30, margin: "0 0 10px", fontWeight: 400 }}>ระบบที่ปรึกษาการตัดสินใจ</h1>
            <p style={{ color: C.sub, fontSize: 16, lineHeight: 1.8, margin: "0 0 36px", fontFamily: "sans-serif" }}>ระบบ Pre-Session สำหรับลูกค้า Born to Bee</p>
            <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              <button onClick={() => setScreen("login")} style={{ ...primaryBtn(), fontSize: 17, padding: "16px" }}>🔐 เข้าสู่ระบบ (ลูกค้า)</button>
              <button onClick={() => setScreen("admin")} style={{ background: "transparent", border: `1px solid ${C.border}`, borderRadius: 12, padding: "14px", color: C.sub, fontSize: 15, fontFamily: "sans-serif", cursor: "pointer" }}>⚙️ Admin Dashboard (บี)</button>
            </div>
          </div>
        )}

        {screen === "login" && !client && <LoginScreen onLogin={c => { setClient(c); setScreen("nickname"); }} />}
        {screen === "nickname" && client && <NicknameScreen client={client} onConfirm={n => { setNickname(n); setScreen("form"); }} />}
        {screen === "form" && client && nickname && !submitted && <PreSessionForm client={client} nickname={nickname} onSubmitted={r => { setSubmitted(r); setScreen("thanks"); }} />}
        {screen === "thanks" && submitted && <ThankYou record={submitted} />}

        {screen === "admin" && !isAdmin && (
          <div style={{ maxWidth: 400, width: "100%" }}>
            <div style={card}>
              <SecTitle icon="⚙️" text="Admin Dashboard" sub="รหัสผ่านสำหรับบีเท่านั้นค่ะ" />
              <input type="password" value={adminCode} onChange={e => setAdminCode(e.target.value)} onKeyDown={e => e.key==="Enter"&&verifyAdmin()} placeholder="รหัสผ่าน" style={{ ...input, marginBottom: 12 }} onFocus={e=>e.target.style.borderColor=C.accent} onBlur={e=>e.target.style.borderColor=C.border} />
              {adminErr && <p style={{ color: "#e07070", fontSize: 14, fontFamily: "sans-serif", textAlign: "center", margin: "0 0 12px" }}>รหัสไม่ถูกต้องค่ะ</p>}
              <button onClick={verifyAdmin} style={{ ...primaryBtn(), width: "100%", padding: "15px" }}>เข้าสู่ระบบ →</button>
            </div>
            <button onClick={reset} style={{ background: "transparent", border: "none", color: C.dim, fontSize: 14, fontFamily: "sans-serif", cursor: "pointer", marginTop: 16, display: "block", width: "100%", textAlign: "center" }}>← กลับหน้าหลัก</button>
          </div>
        )}
        {screen === "admin" && isAdmin && <AdminDashboard onLogout={() => { setIsAdmin(false); setAdminCode(""); setScreen("home"); }} />}

        {["login", "nickname", "form", "thanks"].includes(screen) && (
          <button onClick={reset} style={{ background: "transparent", border: "none", color: C.dim, fontSize: 14, fontFamily: "sans-serif", cursor: "pointer", marginTop: 24 }}>← กลับหน้าหลัก</button>
        )}
      </div>
    </div>
  );
}
