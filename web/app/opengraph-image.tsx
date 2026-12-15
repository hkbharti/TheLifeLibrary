import { ImageResponse } from 'next/og';

export const alt = 'Hrishikesh Bharti — Java / Spring Boot / ML Portfolio & Knowledge Hub';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          height: '100%',
          width: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          backgroundColor: '#0c1016',
          color: '#edf1f6',
          padding: '64px 72px',
          fontFamily: 'system-ui, sans-serif',
          border: '1px solid #303a48',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
            <div
              style={{
                width: 56,
                height: 56,
                borderRadius: 14,
                backgroundColor: 'rgba(165, 180, 252, 0.14)',
                border: '1px solid rgba(165, 180, 252, 0.45)',
                color: '#a5b4fc',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: 22,
                fontWeight: 700,
              }}
            >
              HB
            </div>
            <div style={{ fontSize: 24, fontWeight: 700, color: '#edf1f6' }}>TheLifeLibrary</div>
          </div>
          <div
            style={{
              padding: '8px 18px',
              borderRadius: 999,
              backgroundColor: 'rgba(16, 185, 129, 0.14)',
              border: '1px solid rgba(16, 185, 129, 0.4)',
              color: '#10b981',
              fontSize: 18,
              fontWeight: 600,
            }}
          >
            JAVA 21 • SPRING BOOT 4 • APPLIED ML
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          <div style={{ fontSize: 64, fontWeight: 800, letterSpacing: '-0.03em', lineHeight: 1.05 }}>
            Hrishikesh Bharti
          </div>
          <div style={{ fontSize: 28, color: '#a5b4fc', fontWeight: 600 }}>
            Backend Software Engineer • TCS • Portfolio &amp; Knowledge Hub
          </div>
          <div style={{ fontSize: 22, color: '#a1a1aa', maxWidth: 940, lineHeight: 1.45 }}>
            Production Java services, Spring Boot APIs, CI/CD automation, PostgreSQL Knowledge Vault, Digital
            Bookshelf &amp; 52-Week Consistency Tracker.
          </div>
        </div>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            borderTop: '1px solid #303a48',
            paddingTop: 24,
            fontSize: 20,
            color: '#a1a1aa',
          }}
        >
          <div>github.com/hkbharti</div>
          <div style={{ color: '#10b981', fontWeight: 600 }}>99% Prod Reliability • -40% Deploy Effort</div>
        </div>
      </div>
    ),
    { ...size }
  );
}
