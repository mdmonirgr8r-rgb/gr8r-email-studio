/** The button of the email in the hero, the way the export writes it. Only the spaces at the start of a line are ours. A test compares it with a fresh export. */
export const CODE = `<!--[if mso | IE]><table role="presentation" border="0"
  cellpadding="0" cellspacing="0"><tr><td class=""
  style="vertical-align:top;width:548px;" ><![endif]-->
  <table border="0" cellpadding="0" cellspacing="0" role="presentation"
    style="border-collapse:separate;line-height:100%;">
    <tbody>
      <tr>
        <td align="center" bgcolor="#2b1400" role="presentation"
          style="border:none;border-radius:30px;cursor:auto;
          mso-padding-alt:18px 36px;background:#2b1400;" valign="middle">
          <a href="https://example.com/arc" style="display:inline-block;
            background:#2b1400;color:#ffffff;
            font-family:'Manrope', Helvetica, Arial, sans-serif;
            font-size:17px;font-weight:700;line-height:1.2;">
            Pre-order Arc, $240
          </a>
        </td>
      </tr>
    </tbody>
  </table>
<!--[if mso | IE]></td></tr></table><![endif]-->`;
/** The same email in every other format, cut from a real export of the same template. A test compares each line with a fresh one. */
export const SAMPLES: Record<string, [file: string, code: string]> = {
  html: ['autumn-launch.html', CODE],
  text: ['autumn-launch.txt', `Norr
From 6 May

One arm. One light. That is it.
-------------------------------

[Brass desk lamp glowing on an orange backdrop]

360°
The arm turns all the way round.

9 watts
Bright enough to draw by.

25 years
Every part can be replaced.

Pre-order Arc, $240: https://example.com/arc

Norr Light, 17 Foundry Road, Example City. Unsubscribe ({{unsubscribe_url}})`],
  json: ['autumn-launch.email.json', `{
  "format": "gr8r-email/1",
  "name": "Autumn launch",
  "doc": {
    "subject": "Arc, a lamp with one moving part",
    "theme": {
      "heading": "manrope",
      "size": 16,
      "width": 620,
      "radius": 30,
    "sections": [
            "type": "button",
            "label": "Pre-order Arc, $240",
            "href": "https://example.com/arc",
            "size": 17,
            "weight": 700,
            "px": 36,
            "py": 18`],
  mjml: ['autumn-launch.mjml', `<mj-section background-color="#f78616"
  padding="0px 36px 56px 36px" css-class="sp">
  <mj-column width="100%" vertical-align="top">
    <mj-button padding="0px 0px 0px 0px"
      href="https://example.com/arc" align="center"
      background-color="#2b1400" color="#ffffff"
      border="none" border-radius="30px"
      font-family="'Manrope', Helvetica, Arial, sans-serif"
      font-size="17px" font-weight="700" line-height="1.2"
      inner-padding="18px 36px">
      Pre-order Arc, $240
    </mj-button>
  </mj-column>
</mj-section>`],
  zip: ['autumn-launch.zip', `images/lamp.jpg
index.html
email.txt
email.mjml
email.json
README.txt`],
  figma: ['autumn-launch.figma.json', `{
  "kind": "button",
  "name": "Button",
  "text": "Pre-order Arc, $240",
  "font": {
    "family": "Manrope",
    "weight": 700,
    "size": 17,
    "lh": 1.2,
    "ls": 0,
    "color": "#ffffff",
  "pad": [0, 0, 0, 0],
  "w": 548,
  "fill": "#2b1400",
  "align": "center",
  "radius": [30, 30, 30, 30],`],
  framer: ['Top.tsx', `// Top, made in Gr8r Email Studio
import { addPropertyControls, ControlType } from "framer"

/**
 * @framerSupportedLayoutWidth any-prefer-fixed
 * @framerSupportedLayoutHeight auto
 * @framerIntrinsicWidth 620
 */
export default function Top(props) {
  return (
    <section style={{ width: "100%",
      boxSizing: "border-box", display: "flex",
      flexWrap: "wrap", gap: 24,
      padding: "28px 36px 0px 36px",
      background: "#f78616", ...props.style }}>`],
  tokens: ['autumn-launch.tokens.json', `{
  "email": {
    "color": {
      "light": {
        "canvas": { "$type": "color", "$value": "#f78616" },
        "paper": { "$type": "color", "$value": "#f78616" },
        "ink": { "$type": "color", "$value": "#2b1400" },
        "muted": { "$type": "color", "$value": "#5c3206" },
        "accent": { "$type": "color", "$value": "#2b1400" },
        "onaccent": { "$type": "color", "$value": "#ffffff" },
        "tint": { "$type": "color", "$value": "#f7a93c" },
        "line": { "$type": "color", "$value": "#c86f08" }`],
};
/** What the export offers, and which plan has it. The plan comes from the file that enforces it. */
export const FORMATS: [id: string, name: string, note: string][] = [['html', 'HTML', 'Tables and inline styles'], ['text', 'Plain text', 'For every inbox'], ['json', 'JSON', 'Open it again later'], ['mjml', 'MJML', 'For your developers'], ['zip', 'ZIP', 'With all pictures'], ['figma', 'Figma', 'As layers'], ['framer', 'Framer', 'As a component'], ['tokens', 'Design tokens', 'Colors, type, spaces']];
