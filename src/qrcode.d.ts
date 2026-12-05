declare module 'qrcode' {
  const QRCode: { toDataURL(value: string, options?: unknown): Promise<string> }
  export default QRCode
}
