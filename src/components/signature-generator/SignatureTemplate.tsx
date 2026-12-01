/* eslint-disable @next/next/no-img-element */
import type { CSSProperties, ReactNode, Ref } from "react";
import type { Brand, SignatureData } from "@/lib/signature-generator/types";

type Props = {
  data: SignatureData;
  brand: Brand;
  ref?: Ref<HTMLDivElement>;
};

/**
 * ONE renderer for every brand, used by the generator and the brand editor preview.
 *
 *   brand.layout         → the brand's look (photo side, icon sizes, phone format, colours…)
 *   brand.webinarBanner  → optional banner above the logo banner, switched on/off by admins
 *
 * Note: Tailwind's base styles make <img> display:block and collapse table borders,
 * so those are set explicitly here to match how the HTML looks in an email client.
 * Everything uses inline styles and tables because email clients ignore stylesheets.
 */
export default function SignatureTemplate({ data, brand, ref }: Props) {
  const L = brand.layout;

  const font = brand.fontFamily;
  const nameColor = "#333";
  const textColor = "#333";
  const mutedColor = "#666";
  const legalColor = "#777";
  const container: CSSProperties = L.container;

  // Shared text styles, taken from the existing HTML templates.
  const ROW: CSSProperties = { fontSize: 14, color: mutedColor };
  const TEXT: CSSProperties = { fontSize: 12, color: textColor, textDecoration: "none" };

  const fullName = `${data.fName} ${data.lName}`.trim() || "Your Name";
  const hours = data.hours.trim() || brand.hours || "";
  const websiteLabel = brand.website.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "");

  // ---- Webinar banner (set per brand on the Brands page) ----------------------
  const wb = brand.webinarBanner;
  const extraBanner = wb?.enabled && wb.image ? { src: wb.image, link: wb.link, alt: wb.alt || "Webinar" } : null;

  // ---- Contact rows -------------------------------------------------------
  type Row = { key: string; icon?: string; content: ReactNode };
  const rows: Row[] = [];

  const email = data.email || "you@company.com.au";
  rows.push({
    key: "email",
    icon: brand.icons.email,
    content: <a href={`mailto:${email}`} style={{ ...TEXT, wordBreak: "break-word" }}>{email}</a>,
  });

  if (L.phoneMode === "labelled") {
    // D: is required (directLine); P: is optional and entered by the user (phone)
    if (data.directLine) rows.push({ key: "direct", icon: brand.icons.phone, content: <><b>D:</b> {data.directLine}</> });
    if (data.phone) rows.push({ key: "main", icon: brand.icons.main ?? brand.icons.phone, content: <><b>P:</b> {data.phone}</> });
  } else {
    const numbers = [data.phone, data.directLine].filter(Boolean).join(" | ");
    if (numbers) rows.push({ key: "phone", icon: brand.icons.phone, content: numbers });
  }

  if (L.websiteRow) {
    rows.push({
      key: "web",
      icon: brand.icons.web,
      content: <a href={brand.website} style={TEXT}>{websiteLabel}</a>,
    });
  }

  // ---- Hours line ---------------------------------------------------------
  const hoursLines = hours.split("\n").flatMap((line, i) => (i === 0 ? [line] : [<br key={i} />, line]));
  const hoursLine = hours && (
    <div style={{ ...ROW, marginTop: 10 }}>
      <span style={{ ...TEXT, paddingLeft: L.hoursStyle === "plain" ? 0 : 2 }}>
        {L.hoursStyle === "plain"
          ? <><strong>Hours:</strong> {hoursLines}</>
          : <i><strong>Hours: {hoursLines}</strong></i>}
      </span>
    </div>
  );

  // ---- Cells --------------------------------------------------------------
  const photoImg = data.photo && (
    <img src={data.photo} width={L.photo.size} height={L.photo.size} alt="Profile Photo"
      style={{
        display: "inline-block", verticalAlign: "bottom", height: "auto", width: "100%",
        maxWidth: L.photo.size, ...L.photo.style,
      }} />
  );

  const photoCell = data.photo && (
    <td style={{ width: `${L.photo.cellWidth}%`, verticalAlign: "middle", textAlign: L.photo.align }}>
      {L.photo.ring ? (
        <div style={{ display: "inline-block", padding: 4, borderRadius: "100%", backgroundImage: L.photo.ring }}>
          {photoImg}
        </div>
      ) : photoImg}
    </td>
  );

  const detailsCell = (
    <td style={{ verticalAlign: "middle", padding: L.detailsPadding, width: data.photo ? `${100 - L.photo.cellWidth}%` : "100%" }}>
      <div style={{ fontSize: 18, fontWeight: "bold", color: nameColor }}>{fullName}</div>
      {data.title && <div style={ROW}>{data.title}</div>}

      {L.hoursPosition === "afterTitle" && hoursLine}

      {rows.map((r, i) => (
        <div key={r.key} style={{ ...ROW, marginTop: i === 0 ? 15 : 5 }}>
          {r.icon && (
            <img src={r.icon} width={L.iconSize} height={L.iconSize} alt=""
              style={{ display: "inline-block", width: L.iconSize, height: L.iconSize, verticalAlign: "middle", border: 0 }} />
          )}{" "}
          <span style={{ ...TEXT, paddingLeft: L.iconGap }}>{r.content}</span>
        </div>
      ))}

      {L.hoursPosition === "afterContacts" && hoursLine}

      {brand.socials.length > 0 && (
        <div style={{ marginTop: 10 }}>
          {brand.socials.map((s, i) => (
            <a key={s.url} href={s.url} target="_blank" style={{ marginLeft: i === 0 ? 0 : 5 }}>
              <img src={s.icon} width={20} height={20} alt={s.label}
                style={{ display: "inline-block", width: 20, height: 20, border: 0 }} />
            </a>
          ))}
        </div>
      )}
    </td>
  );

  // ---- Signature ----------------------------------------------------------
  const { padding: cardPadding = 15, ...cardStyle } = container;

  return (
    <div ref={ref}>
      <table cellPadding={0} cellSpacing={0} border={0} width="100%"
        style={{ borderCollapse: "separate", ...cardStyle, padding: 0, overflow: "hidden" }}>
        <tbody>
          <tr>
            <td style={{ padding: cardPadding }}>
              <table cellPadding={0} cellSpacing={0} border={0} width="100%" style={{ borderCollapse: "separate" }}>
                <tbody>
                  <tr>
                    <td align="left" style={{ fontFamily: font, paddingTop: 10 }}>
                      <table cellPadding={0} cellSpacing={0} border={0} width="100%">
                        <tbody>
                          <tr>
                            {L.photo.side === "left" ? <>{photoCell}{detailsCell}</> : <>{detailsCell}{photoCell}</>}
                          </tr>
                        </tbody>
                      </table>
                    </td>
                  </tr>

                  {/* Optional webinar banner, above the brand banner */}
                  {extraBanner && (
                    <tr>
                      <td style={{ textAlign: "center" }}>
                        <a href={extraBanner.link || undefined} target="_blank">
                          <img src={extraBanner.src} width="100%" alt={extraBanner.alt}
                            style={{ display: "block", width: "100%", height: "auto", paddingTop: 25, border: 0 }} />
                        </a>
                      </td>
                    </tr>
                  )}

                  {/* Brand banner */}
                  <tr>
                    <td>
                      <img src={brand.logo} width="100%" alt={brand.name}
                        style={{ display: "block", width: "100%", paddingTop: extraBanner ? Math.max(L.bannerPaddingTop, 10) : L.bannerPaddingTop, border: 0 }} />
                    </td>
                  </tr>

                  {/* Legal line */}
                  {brand.legal && (
                    <tr>
                      <td style={{ fontFamily: font }}>
                        <p style={{ margin: `${L.legalFontSize}px 0`, lineHeight: "16px", padding: "0 10px", fontSize: L.legalFontSize, color: legalColor, textAlign: "center" }}>
                          {brand.legalTitle && <><b>{brand.legalTitle}</b> - </>}
                          {brand.legal}
                        </p>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  );
}
