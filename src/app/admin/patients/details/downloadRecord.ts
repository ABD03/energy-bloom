import { dayjs } from "@/utils/common";
import { feedbackLabel } from "../_components/feedback";

const esc = (value: unknown) =>
  String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

const date = (value: unknown) =>
  value ? dayjs(value as string).format("ll") : "-";

const field = (label: string, value: unknown) =>
  `<div class="field"><span>${label}</span><b>${esc(value) || "-"}</b></div>`;

const line = (label: string, html: string) =>
  html ? `<div class="line"><b>${label}:</b> ${html}</div>` : "";

const appointmentHtml = (appt: any) => {
  const token = appt?.token
    ? `${dayjs(appt.date).format("DDMM")}/${String(appt.token).padStart(2, "0")}`
    : "";
  const slot = appt?.slot?.startTime
    ? `${appt.slot.day} ${appt.slot.startTime}–${appt.slot.endTime}`
    : "No slot assigned";
  const healer = [appt?.doctor?.name, appt?.doctor?.specialization]
    .filter(Boolean)
    .join(" · ");

  const feedback = (appt?.feedback || []).map(feedbackLabel).join(", ");

  return `<section class="appt">
    <div class="head">
      <strong>${esc(date(appt?.date))}</strong>
      <span>${esc([token, healer, slot].filter(Boolean).join(" · "))}</span>
      <span class="status">${esc(appt?.status)}</span>
    </div>
    ${line("Feedback", esc(feedback))}
    ${line("Notes", esc(appt?.notes))}
    ${
      appt?.briefing
        ? `<div class="line rich"><b>Briefing:</b> ${appt.briefing}</div>`
        : ""
    }
    ${line("Remark", esc(appt?.remark))}
    ${line("Attachments", (appt?.attachments || []).map(esc).join(", "))}
  </section>`;
};

const STYLES = `
  @page { size: A4; margin: 10mm; }
  * { box-sizing: border-box; }
  body { margin: 0; font: 10px/1.35 system-ui, -apple-system, sans-serif; color: #1f2937; }
  h1 { margin: 0; font-size: 15px; }
  h2 { margin: 8px 0 2px; font-size: 12px; }
  .muted { color: #6b7280; }
  .top { border-bottom: 1px solid #1f2937; padding-bottom: 4px; margin-bottom: 4px; }
  .grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 2px 10px; }
  .field span { color: #6b7280; }
  .field span::after { content: ": "; }
  .field b { font-weight: 500; overflow-wrap: anywhere; }
  .appt { border-top: 1px solid #e5e7eb; padding: 3px 0; }
  .head { display: flex; gap: 8px; break-after: avoid; }
  .status { margin-left: auto; text-transform: capitalize; font-weight: 600; }
  .line { overflow-wrap: anywhere; white-space: pre-wrap; }
  .rich { white-space: normal; }
  .rich > b { float: left; margin-right: 3px; }
  .rich p, .rich ul, .rich ol, .rich h1, .rich h2, .rich h3, .rich h4 { margin: 0; font-size: inherit; }
  .rich ul, .rich ol { padding-left: 16px; }
  .rich img { max-width: 100%; max-height: 120px; height: auto; }
  .rich table { max-width: 100%; }
`;

export function downloadRecord(patient: any, appointments: any[]) {
  const age = patient?.dob ? dayjs().diff(patient.dob, "year") : null;
  const count = (status: string) =>
    appointments.filter((a) => a?.status === status).length;
  const title =
    `${patient?.name || "Client"} ${patient?.patientId || ""} - record`
      .replace(/[\\/:*?"<>|]/g, "")
      .trim();

  const html = `<!doctype html><html><head><meta charset="utf-8">
    <title>${esc(title)}</title><style>${STYLES}</style></head><body>
    <div class="top">
      <h1>${esc(patient?.name)}</h1>
      <div class="muted">Client record · ${esc(patient?.patientId)} · Generated ${dayjs().format("lll")}</div>
    </div>
    <div class="grid">
      ${field("Phone", patient?.phone)}
      ${field("Email", patient?.email)}
      ${field("Gender", patient?.gender)}
      ${field("Blood group", patient?.bloodGroup)}
      ${field("Age / DOB", patient?.dob ? `${age} yrs · ${date(patient.dob)}` : "")}
      ${field("Status", patient?.status ? "Active" : "Blocked")}
      ${field("Registered", date(patient?.createdAt))}
    </div>
    ${field("Address", patient?.address)}
    <h2>History (${appointments.length})</h2>
    <div class="muted">
      Attended ${count("attended")} · Upcoming ${count("upcoming")} ·
      Cancelled ${count("cancelled")} · Expired ${count("expired")}
    </div>
    ${appointments.map(appointmentHtml).join("") || "<p>No appointments yet.</p>"}
  </body></html>`;

  const frame = document.createElement("iframe");
  frame.setAttribute("sandbox", "allow-same-origin allow-modals");
  frame.style.cssText = "position:fixed;width:0;height:0;border:0";
  frame.onload = () => {
    const win = frame.contentWindow;
    if (!win) return;
    const previous = document.title;
    document.title = title;
    win.onafterprint = () => {
      document.title = previous;
      frame.remove();
    };
    win.focus();
    win.print();
  };
  frame.srcdoc = html;
  document.body.appendChild(frame);
}
