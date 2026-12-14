/** Butang ikon sahaja dengan sasaran sentuh 44×44 (label wajib untuk pembaca skrin).
 *  `rapat` = margin negatif supaya susun atur tak membesar di tempat yang dahulu cuma ~24px. */
export default function IkonBtn({ label, onClick, children, rapat = false, style, ...rest }) {
  return (
    <button type="button" aria-label={label} title={label} onClick={onClick} style={{
      minWidth: 44, minHeight: 44, display: "inline-flex", alignItems: "center", justifyContent: "center",
      background: "none", border: "none", cursor: "pointer", padding: 0, flexShrink: 0, color: "inherit",
      ...(rapat ? { margin: -10 } : {}), ...style,
    }} {...rest}>{children}</button>
  )
}
