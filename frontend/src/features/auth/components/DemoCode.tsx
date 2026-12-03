/** Testing only: shows the fixed test code. The server sends it only while real emails / SMS are off. */
export function DemoCode({ code }: { code?: string }) {
  if (!code) return null;
  return (
    <p role="status" style={{ fontSize: 13, marginTop: 8, padding: '8px 12px', borderRadius: 8, background: '#FFF4E5', border: '1px dashed #B46D39', color: '#1F2937' }}>
      Testing mode: nothing is really sent. Use code <b>{code}</b>
    </p>
  );
}
