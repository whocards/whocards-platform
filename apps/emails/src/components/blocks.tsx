import {Hr, Link, Section, Text} from '@react-email/components'

import {emailBrand} from '../brand'
import {BrandButton} from './brand-button'

type Children = Readonly<{children: React.ReactNode}>

export function EmailParagraph({children}: Children) {
  return <Text style={paragraph}>{children}</Text>
}

/** The one primary action of an email. */
export function EmailAction({children, href}: Children & Readonly<{href: string}>) {
  return (
    <Section style={{margin: '30px 0', textAlign: 'center'}}>
      <BrandButton href={href}>{children}</BrandButton>
    </Section>
  )
}

export function EmailSignoff({closing, name}: Readonly<{closing: string; name: string}>) {
  return (
    <Text style={paragraph}>
      {closing}
      <br />
      {name}
    </Text>
  )
}

/** Secondary detail below a rule: small, muted, never a second card. */
export function EmailAside({children, title}: Children & Readonly<{title: string}>) {
  return (
    <>
      <Hr style={{borderColor: emailBrand.colors.cardMuted, margin: '28px 0 24px'}} />
      <Text style={asideTitle}>{title}</Text>
      {children}
    </>
  )
}

export function EmailAsideText({children}: Children) {
  return <Text style={asideText}>{children}</Text>
}

export function EmailLink({children, href}: Children & Readonly<{href: string}>) {
  return (
    <Link href={href} style={{color: emailBrand.colors.accent, textDecoration: 'underline'}}>
      {children}
    </Link>
  )
}

const paragraph = {
  color: emailBrand.colors.ink,
  fontSize: '17px',
  lineHeight: '27px',
  margin: '0 0 18px',
}
const asideTitle = {
  color: emailBrand.colors.accent,
  fontSize: '15px',
  fontWeight: 700,
  lineHeight: '22px',
  margin: '0 0 8px',
}
const asideText = {
  color: emailBrand.colors.inkMuted,
  fontSize: '15px',
  lineHeight: '23px',
  margin: '0 0 6px',
}
