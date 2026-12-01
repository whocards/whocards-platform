import type {z} from 'zod'
import {insertUser} from '~server/db'
import {createContactSheetRow} from '~server/gsheet'
import {notifyIntake} from '~server/intake'
import type {cardRequestSchema} from '~utils/schemas'

/** /request-cards' writes: the user row, the sheet row, then the intake email. */
export const submitCardRequest = async (
  {privacy: _privacy, ...request}: z.infer<typeof cardRequestSchema>,
  locals?: App.Locals
) => {
  const newsletter = request.newsletter ?? false
  await insertUser({name: request.name, email: request.email, newsletter})
  await createContactSheetRow({...request, newsletter, requestType: 'cards'})
  void notifyIntake('card-request', {...request, newsletter}, locals)
}
