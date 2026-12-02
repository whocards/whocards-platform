import {Img, Link} from '@react-email/components'

import {emailBrand} from '../brand'

type BrandButtonProps = Readonly<{children: string; href: string}>

/** An image, because Gmail iOS dark mode recolours CSS buttons; `pnpm email:button` makes it. */
export function BrandButton({children, href}: BrandButtonProps) {
  return (
    <div className="gmail-blend-invert">
      <Link href={href} style={{display: 'inline-block'}}>
        <Img
          alt={children}
          height="54"
          src={emailBrand.assetUrl(emailBrand.buttonFile(children))}
          style={{
            border: 0,
            color: emailBrand.colors.accent,
            display: 'block',
            fontFamily: emailBrand.fonts.sans,
            fontSize: '18px',
            fontWeight: 700,
            height: '54px',
            width: 'auto',
          }}
        />
      </Link>
    </div>
  )
}
