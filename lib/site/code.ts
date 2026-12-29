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
/** What the export offers, and which plan has it. The plan comes from the file that enforces it. */
export const FORMATS: [id: string, name: string, note: string][] = [['html', 'HTML', 'Tables and inline styles'], ['text', 'Plain text', 'For every inbox'], ['json', 'JSON', 'Open it again later'], ['mjml', 'MJML', 'For your developers'], ['zip', 'ZIP', 'With all pictures'], ['figma', 'Figma', 'As layers'], ['framer', 'Framer', 'As a component'], ['tokens', 'Design tokens', 'Colors, type, spaces']];
