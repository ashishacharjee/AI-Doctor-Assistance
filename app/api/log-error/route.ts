import { NextResponse } from 'next/server';

export async function POST(req: Request) {
  try {
    const body = await req.json();
    console.error('\n\n=== CLIENT SIDE ERROR CAUGHT ===\n');
    console.error('Message:', body.message);
    console.error('Stack:\n', body.stack);
    console.error('\n================================\n\n');
    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ success: false });
  }
}
