import {
  Body,
  Container,
  Head,
  Html,
  Img,
  Link,
  Preview,
  Section,
  Text,
} from '@react-email/components'

import {emailBrand} from '../brand'

/** Height in CSS px at 600 wide: 360 for a Card, 300 for a headline. */
type Hero = Readonly<{file: string; alt: string; height: number}>

export function EmailShell({
  children,
  hero,
  preview,
}: Readonly<{children: React.ReactNode; hero?: Hero; preview: string}>) {
  return (
    <Html lang="en">
      <Head>
        <meta content="dark" name="color-scheme" />
        <meta content="dark" name="supported-color-schemes" />
        <style>{gmailKeepColors}</style>
      </Head>
      <Preview>{preview}</Preview>
      <Body
        className="body"
        style={{
          backgroundColor: emailBrand.colors.background,
          fontFamily: emailBrand.fonts.sans,
          margin: 0,
        }}
      >
        {/* Gmail drops body styles and Outlook ignores CSS backgrounds, so the dark canvas is also a bgcolor table. */}
        <Section
          bgcolor={emailBrand.colors.background}
          style={{
            backgroundColor: emailBrand.colors.background,
            backgroundImage: emailBrand.fills.canvas,
            padding: '32px 12px',
          }}
        >
          <Container style={{margin: '0 auto', maxWidth: '600px'}}>
            <Section style={{padding: '8px 8px 24px'}}>
              <Img
                alt="WhoCards"
                height="31"
                src={emailBrand.assetUrl('logo.png')}
                style={{
                  color: emailBrand.colors.accent,
                  display: 'block',
                  fontSize: '22px',
                  fontWeight: 800,
                }}
                width="160"
              />
            </Section>
            {hero && (
              <Img
                alt={hero.alt}
                height={hero.height}
                src={emailBrand.assetUrl(hero.file)}
                style={{
                  borderRadius: '24px',
                  color: emailBrand.colors.ink,
                  display: 'block',
                  marginBottom: '16px',
                  fontSize: '28px',
                  fontWeight: 800,
                  height: 'auto',
                  maxWidth: '100%',
                }}
                width="600"
              />
            )}
            <Section
              bgcolor={emailBrand.colors.card}
              style={{
                backgroundColor: emailBrand.colors.card,
                backgroundImage: emailBrand.fills.card,
                borderRadius: '24px',
                padding: '32px 28px',
              }}
            >
              <GmailKeepColors>{children}</GmailKeepColors>
            </Section>
            <GmailKeepColors>
              <Text
                style={{
                  color: emailBrand.colors.inkMuted,
                  fontSize: '12px',
                  lineHeight: '18px',
                  margin: '24px 8px 0',
                  textAlign: 'center',
                }}
              >
                WhoCards helps people move past “What do you do?” toward “Who are you?”
                <br />
                <Link href="https://whocards.cc" style={{color: emailBrand.colors.accent}}>
                  whocards.cc
                </Link>
              </Text>
            </GmailKeepColors>
          </Container>
        </Section>
      </Body>
    </Html>
  )
}

/** Undoes Gmail iOS dark-mode inversion for text, and `gmail-blend-invert` re-flips images inside it; `u + .body` only matches Gmail. */
const gmailKeepColors = `
u + .body .gmail-blend-screen { background: #000; mix-blend-mode: screen; }
u + .body .gmail-blend-difference { background: #000; mix-blend-mode: difference; }
u + .body .gmail-blend-invert { mix-blend-mode: difference; }
`

function GmailKeepColors({children}: Readonly<{children: React.ReactNode}>) {
  return (
    <div className="gmail-blend-screen">
      <div className="gmail-blend-difference">{children}</div>
    </div>
  )
}
