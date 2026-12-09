import type {z} from 'zod'
import {orderTotal} from '~constants/card-order'
import type {CardOrderPrices} from '~constants/card-order'
import {insertUser} from '~server/db'
import {createContactSheetRow} from '~server/gsheet'
import {notifyIntake} from '~server/intake'
import type {cardRequestSchema} from '~utils/schemas'

export const submitCardRequest = async (
  {privacy: _privacy, ...request}: z.infer<typeof cardRequestSchema>,
  prices: CardOrderPrices,
  locals?: App.Locals
) => {
  const newsletter = request.newsletter ?? false
  const order = orderTotal(request.quantity, request.country, prices)
  const fields = {
    ...request,
    newsletter,
    zone: order.zone,
    total: order.total === null ? 'quote' : `${order.total} EUR`,
  }
  await insertUser({name: request.name, email: request.email, newsletter})
  await createContactSheetRow({...fields, requestType: 'cards'})
  void notifyIntake('card-request', fields, locals)
  return order
}
