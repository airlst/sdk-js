export interface EventInterface {
  id: string
  name: object
  extended_fields: object
  locales: Array<LocaleInterface>
  default_locale: LocaleInterface
  additional_locales: Array<LocaleInterface>
  registration_type: string
  /**
   * IANA identifier of the event timezone, e.g. `Europe/Berlin`.
   *
   * Every datetime the API emits and accepts is an absolute UTC instant, never event-local wall
   * clock. This is what to render those instants in, and what to convert a wall-clock time picked
   * by a user *from* before sending it back (AIRLST-5311).
   */
  timezone: string
}

interface LocaleInterface {
  id: string
  code: string
  label: string
}

export interface GuestGroupInterface {
  id: string
  name: {
    [locale: string]: string
  }
}

export interface GuestInterface {
  id: string
  code: string
  role: string
  status: string
  extended_fields: object
  guest_group: GuestGroupInterface | null
  booking: BookingInterface
  contact: ContactInterface
  files: Array<AttachmentInterface>
  reservations: Array<ReservationInterface>
  guest_managers: Array<GuestManagerInterface>
  main_guest?: GuestInterface
  companion_guests?: Array<GuestInterface>
  recommended_by?: GuestInterface
  recommended_guests?: Array<GuestInterface>
}

export interface GuestManagerInterface
  extends Omit<GuestInterface, 'guest_managers'> {
  managed_guests: Array<GuestInterface>
}

export interface QuotaIncreaseRequestInterface {
  id: string
  guest_group_id: string
  requested_by_guest_manager_id: string
  requested_amount: number
  status: 'requested' | 'approved' | 'rejected'
  created_at: string
  resolved_at: string | null
}

export interface BookingInterface {
  extended_fields: object
}

// Used both as a response shape and as a request body (guest create/update,
// Contact.update), so every field is optional: the API treats them as nullable
// and callers routinely send a partial object.
export interface ContactInterface {
  // Response only. Pass it back as `contact_id` on guest creation to link the
  // new guest to this contact instead of creating a duplicate.
  id?: string
  code?: string
  sex?: string
  full_name?: string
  first_name?: string
  last_name?: string
  email?: string
  phone?: string
  mobile?: string
  company_name?: string
  job_title?: string
  address_line_1?: string
  address_line_2?: string
  zip?: string
  city?: string
  country?: string
  extended_fields?: object
}

export interface EmailTemplateInterface {
  id: string
  name: string
  subject: {
    [locale: string]: string
  }
  sender_name: {
    [locale: string]: string
  }
  bcc: string
  reply_to: string
  preview: {
    [locale: string]: string
  }
  html: {
    [locale: string]: string
  }
  json: {
    [locale: string]: string
  }
  booking_status_hook: string
  uses_wallet_ticket: boolean
  uses_pdf_ticket: boolean
  uses_calendar_event: boolean
  sender_identity_id: string
}

export interface AttachmentInterface {
  file_name: string
  uuid: string
  original_url: string
  extension: string
  size: number
  visibility: string
  key: string
}

export interface BookableGroupInterface {
  id: string
  name: string
  type: string
  description: string
  create_reservation_on_checkin: boolean
  max_number_of_reservations: number
}

export interface CarBookableInterface {
  id: string
  name: string
  description: string
  code: string
  make: string
  model: string
  year: number
  color: string
  license_plate: string
  fuel_type: string
  extended_fields: object
  bookable_group: BookableGroupInterface
  reservations: Array<ReservationInterface>
}

export interface ReservationInterface {
  id: string
  starts_at: string
  ends_at: string
  guest: GuestInterface
  bookable: CarBookableInterface
}

export interface OrderInterface {
  id: string
  status: string
  /** `refund` marks a cancellation invoice: negative totals and negative line quantities. */
  order_type: OrderTypeType
  order_status: OrderStatusType
  /** ISO 4217 code of the order, e.g. `EUR`. */
  currency: string
  /** The invoice number, or the cancellation invoice number on an order of type `refund`. */
  invoice_number: string | null
  /** On an order of type `refund`: the invoice that this cancellation invoice cancels. */
  referenced_invoice_number: string | null
  total_net_price_in_minor_unit: number
  total_gross_price_in_minor_unit: number
  total_vat_in_minor_unit: number
  line_items: Array<OrderLineItemInterface>
  reservations: Array<ReservationInterface>
  created_at: string
  updated_at: string
  /**
   * The fields below come only from `getOrder()`, only for an order of type `order`, and only when
   * the company has the `refunds` module. Without the module they are absent (AIRLST-5997).
   *
   * How much of the order is refunded.
   */
  refund_state?: RefundStateType
  /** True when the order accepts a cancellation and a line has an open quantity. */
  refundable?: boolean
  /** The methods that `cancelOrderLines()` accepts now. Empty when the order is not refundable. */
  refund_methods?: Array<RefundMethodType>
  /** The refunds of the order, oldest first. */
  refunds?: Array<RefundInterface>
  /**
   * The oldest refund that the system found at the payment provider and no cancellation invoice
   * covers. Pass its `id` as `external_refund_row_id` to `cancelOrderLines()` (with the method
   * `outside_airlst`) to link it. Null when there is none.
   */
  refund_without_document?: {
    id: string
    amount_in_minor_unit: number
  } | null
  /** The invoice, then the cancellation invoices. Download one with `downloadOrderDocument()`. */
  documents?: Array<OrderDocumentInterface>
}

export type OrderTypeType = 'order' | 'refund'

export type OrderStatusType =
  | 'cart'
  | 'payment_pending'
  | 'payment_failed'
  | 'completed'
  | 'refunded'
  | 'voided'

export type RefundStateType = 'none' | 'partial' | 'full' | 'failed'

/**
 * How the money goes back: `provider` (the payment provider refunds the payment), `own_transfer`
 * (you transfer it yourself and mark it paid later) or `outside_airlst` (it is settled already).
 */
export type RefundMethodType = 'provider' | 'own_transfer' | 'outside_airlst'

export type RefundStatusType =
  | 'open'
  | 'running'
  | 'refunded'
  | 'failed'
  | 'refunded_manually'
  | 'external_without_document'

export interface RefundInterface {
  id: string
  order_id: string
  /** The cancellation invoice of this refund. */
  refund_order_id: string | null
  method: RefundMethodType
  status: RefundStatusType
  failure_kind: 'provider_refused' | 'result_unknown' | null
  failure_reason: string | null
  amount_in_minor_unit: number
  currency: string
  provider: string | null
  attempts: number
  retried_at: string | null
  completed_at: string | null
  created_at: string | null
}

export interface OrderDocumentInterface {
  /** The `documentUuid` of `downloadOrderDocument()`. */
  id: string
  type: 'invoice' | 'cancellation_invoice'
  number: string
  created_at: string | null
  /** Same as `download_url`. */
  url: string
  /** The link of the PDF download route. Send the API key with the request. */
  download_url: string
}

export interface OrderLineItemInterface {
  id: string
  addon_id: string
  guest_code: string
  start_at: string | null
  end_at: string | null
  quantity: number
  /**
   * The fields below come only from `getOrder()` with the `refunds` module (AIRLST-5997).
   *
   * The quantity that cancellation invoices cancelled already.
   */
  cancelled_quantity?: number
  /** The quantity that no active holder keeps and no cancellation line covers yet. */
  released_uncancelled_quantity?: number
  /** The quantity that a new cancellation can still take. Zero when the order is not refundable. */
  refundable_quantity?: number
  /**
   * The full open gross amount of `refundable_quantity`, in minor units. A cancellation of a part
   * of the quantity must send the open amount of that part (see `cancelOrderLines()`).
   */
  refundable_amount_in_minor_unit?: number
}

export interface PriceInterface {
  net: number
  gross: number
  vat: number
  vat_rate: number
}

export interface AvailabilityInterface {
  /**
   * Absolute UTC instant (`2030-06-03T07:00:00.000000Z`), never event-local wall clock. Render it in
   * the event timezone, which `listAvailabilities()` returns as `data.timezone` (AIRLST-5311).
   */
  starts_at: string
  /** Absolute UTC instant. Same semantics as `starts_at`. */
  ends_at: string
  per_night_total_capacity: Record<string, Record<string, number>> | null
  per_night_remaining_capacity: Record<string, Record<string, number>> | null
  per_night_price: Record<string, Record<string, PriceInterface>> | null
  /** Quantity-based (FIXED) bookables only: price per item, keyed by guest group. */
  per_item_price: Record<string, PriceInterface> | null
  /**
   * Slot-based (FLEXIBLE with a slot length) bookables only: price per slot, keyed by guest group
   * and then by the slot length in minutes. The price does not scale with the slot length.
   */
  per_duration_price: Record<string, Record<string, PriceInterface>> | null
  buffer_time: number
  min: number
  max: number
  /**
   * Slot-based (FLEXIBLE) configuration. Derive the bookable slots from it: convert `starts_at` into
   * the event timezone (`data.timezone` on the same response), step
   * `duration_minutes + buffer_minutes` in that local wall clock until the window closes, then
   * convert each slot boundary back to UTC — which is how the server generates them.
   *
   * Stepping in UTC instead only agrees with the server while the offset is constant: across a DST
   * transition inside the window, consecutive slots are NOT a fixed number of UTC minutes apart and
   * the two grids diverge.
   *
   * Each slot covers `[slot_start, slot_start + duration_minutes)` and seats `capacity_per_slot`
   * units. A window whose closing time is not after its opening time (e.g. 22:00–06:00, or
   * 00:00–00:00 for 24/7) runs past midnight, and every day of the availability repeats the full
   * window. Book each slot as its own `line_items` entry via `addOrderLineItem()`.
   *
   * `duration_minutes` is the mode signal — it is null for every non-slot availability (including
   * legacy free-duration FLEXIBLE, which uses `min` / `max` / `buffer_time` above).
   * `buffer_minutes` and `capacity_per_slot` always carry their column defaults (0 / 1) and say
   * nothing about the mode, so do not detect slot mode from them.
   */
  duration_minutes: number | null
  buffer_minutes: number | null
  capacity_per_slot: number | null
}

export interface ImportableFieldInterface {
  key: string
  label: string
}

export interface GuestsImportInterface {
  id: string
  event_id: string
  user_id: string | null
  rows: number
  status: 'created' | 'dispatched' | 'done'
  batch_id: string | null
  cloud_output_path: string | null
  temporary_cloud_output_url: string | null
  created_at: string
}

// Spec schema: GuessImportFieldsResponse
export interface GuessImportFieldsResponseInterface {
  available_fields: Array<ImportableFieldInterface>
  possible_fields: Array<string | null>
  header: Array<string>
  preview_values: Array<Array<string>>
  number_of_rows: number
}
