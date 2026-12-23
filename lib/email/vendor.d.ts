declare module 'mjml' { export default function mjml2html(mjml: string, o?: object): Promise<{ html: string; errors: { formattedMessage?: string; message: string }[] }>; }
