import { Api, PaginationInterface } from '../Api'
import {
  AvailabilityInterface,
  BookableGroupInterface,
  CarBookableInterface,
  OrderInterface,
  RefundMethodType,
  ReservationInterface,
} from '../interfaces'

export const Bookable = class {
  public eventId: string

  constructor(eventId: string) {
    this.eventId = eventId
  }

  public async listGroups(): Promise<ListGroupsResponseInterface> {
    return await Api.sendRequest(`/events/${this.eventId}/bookables/groups`)
  }

  public async listBookables(
    bookableGroupUuid: string,
  ): Promise<ListBookablesResponseInterface> {
    return await Api.sendRequest(
      `/events/${this.eventId}/bookables/groups/${bookableGroupUuid}`,
    )
  }

  public async listAvailabilities(
    bookableGroupUuid: string,
    bookableObjectUuid: string,
    body: ListAvailabilitiesInterface,
  ): Promise<ListAvailabilitiesResponseInterface> {
    return await Api.sendRequest(
      `/events/${this.eventId}/bookables/groups/${bookableGroupUuid}/objects/${bookableObjectUuid}/availability`,
      {
        method: 'post',
        body: JSON.stringify(body),
      },
    )
  }

  public async createReservation(
    bookableGroupUuid: string,
    body: CreateReservationInterface,
  ): Promise<CreateReservationResponseInterface> {
    return await Api.sendRequest(
      `/events/${this.eventId}/bookables/groups/${bookableGroupUuid}/reservations`,
      {
        method: 'post',
        body: JSON.stringify(body),
      },
    )
  }

  public async deleteReservation(
    guestCode: string,
    reservationUuid: string,
  ): Promise<void> {
    await Api.sendRequest(
      `/events/${this.eventId}/bookables/guests/${guestCode}/reservations/${reservationUuid}`,
      {
        method: 'delete',
      },
    )
  }

  public async createOrder(
    body: CreateOrderInterface,
  ): Promise<CreateOrderResponseInterface> {
    return await Api.sendRequest(`/events/${this.eventId}/bookables/orders`, {
      method: 'post',
      body: JSON.stringify(body),
    })
  }

  public async listOrders(
    bookingId: string,
  ): Promise<ListOrdersResponseInterface> {
    const queryString = new URLSearchParams({
      booking_id: bookingId,
    }).toString()

    return await Api.sendRequest(
      `/events/${this.eventId}/bookables/orders?${queryString}`,
    )
  }

  public async getOrder(
    orderUuid: string,
  ): Promise<ShowOrderResponseInterface> {
    return await Api.sendRequest(
      `/events/${this.eventId}/bookables/orders/${orderUuid}`,
    )
  }

  public async addOrderLineItem(
    orderUuid: string,
    body: AddOrderLineItemInterface,
  ): Promise<AddOrderLineItemResponseInterface> {
    return await Api.sendRequest(
      `/events/${this.eventId}/bookables/orders/${orderUuid}/line-items`,
      {
        method: 'post',
        body: JSON.stringify(body),
      },
    )
  }

  public async deleteOrderLineItem(
    orderUuid: string,
    lineItemUuid: string,
  ): Promise<void> {
    await Api.sendRequest(
      `/events/${this.eventId}/bookables/orders/${orderUuid}/line-items/${lineItemUuid}`,
      {
        method: 'delete',
      },
    )
  }

  public async bulkDeleteOrderLineItems(
    orderUuid: string,
    body: BulkDeleteOrderLineItemsInterface,
  ): Promise<BulkDeleteOrderLineItemsResponseInterface> {
    return await Api.sendRequest(
      `/events/${this.eventId}/bookables/orders/${orderUuid}/line-items/bulk-delete`,
      {
        method: 'post',
        body: JSON.stringify(body),
      },
    )
  }

  /**
   * Cancels paid order lines and issues a cancellation invoice with its own number. Resolves with
   * that cancellation invoice: an order of type `refund` with negative totals and lines.
   *
   * Needs the `refunds` module (400 without it) and an API key user with the permission
   * `payment:order:update` (403 without it). Read the open quantities and amounts from
   * `getOrder()` first: each line must send the full open amount of its quantity (422 otherwise).
   *
   * Pass `idempotencyKey` (at most 100 characters) to repeat the call safely after a timeout. A
   * repeat with the same key for the same order resolves with the first cancellation invoice and
   * cancels nothing, also when the body differs. Use a new key for each cancellation, and reuse a
   * key only to retry the same cancellation. Without a key, or with an empty key, the call has no
   * replay protection: a retry can cancel again (AIRLST-5997).
   */
  public async cancelOrderLines(
    orderUuid: string,
    body: CancelOrderLinesInterface,
    idempotencyKey?: string,
  ): Promise<CancelOrderLinesResponseInterface> {
    return await Api.sendRequest(
      `/events/${this.eventId}/bookables/orders/${orderUuid}/cancellations`,
      {
        method: 'post',
        body: JSON.stringify(body),
        ...(idempotencyKey === undefined
          ? {}
          : { headers: { 'Idempotency-Key': idempotencyKey } }),
      },
    )
  }

  /**
   * Downloads the PDF of the invoice or of a cancellation invoice of an order. Read the document
   * ids from `documents` in `getOrder()`.
   *
   * Needs an API key user with the permission `payment:invoice:download` (403 without it). Needs
   * the `refunds` module, except for a purchase on invoice: its documents are available also
   * without the module. Other orders without the module get 400.
   *
   * Throws the response with status 404 when the document does not belong to the order or is not
   * issued yet. Throws the response with status 409 while the PDF renders: retry after a short
   * wait (AIRLST-5997).
   */
  public async downloadOrderDocument(
    orderUuid: string,
    documentUuid: string,
  ): Promise<Blob> {
    const response = await Api.sendRawRequest(
      `/events/${this.eventId}/bookables/orders/${orderUuid}/documents/${documentUuid}`,
      {
        headers: { accept: 'application/pdf' },
      },
    )

    return await response.blob()
  }

  public async assignBookables(body: AssignBookablesInterface): Promise<void> {
    await Api.sendRequest(`/events/${this.eventId}/bookables/assignments`, {
      method: 'post',
      body: JSON.stringify(body),
    })
  }
}

interface ListGroupsResponseInterface {
  data: {
    bookableGroups: Array<BookableGroupInterface>
  }
  meta?: {
    pagination: PaginationInterface
  }
}

interface ListBookablesResponseInterface {
  data: {
    bookables: Array<CarBookableInterface>
  }
  meta?: {
    pagination: PaginationInterface
  }
}

interface ListAvailabilitiesInterface {
  /**
   * Start of the window to list availabilities for. An absolute instant: a value without a zone is
   * read as UTC, not as event-local time.
   */
  start_date: string
  /** End of the window. Same instant semantics as `start_date`. */
  end_date: string
  guest_code?: string
}

interface ListAvailabilitiesResponseInterface {
  data: {
    /**
     * IANA identifier of the event timezone, e.g. `Europe/Berlin`. Every `starts_at` / `ends_at` in
     * `availabilities` — and every slot derived from them — is an absolute UTC instant. This is the
     * timezone the slot grid was generated in, so a client deriving slots from `duration_minutes`
     * needs no second request to convert against (AIRLST-5311).
     */
    timezone: string
    availabilities: Array<AvailabilityInterface>
  }
}

interface CreateReservationInterface {
  guest_code: string
  reservations: Array<{
    bookable_id: string
    /**
     * Required unless the bookable is an add-on with a FIXED availability type, which has no
     * date window — for those the reservation is stored without dates.
     *
     * An absolute instant: UTC (`…Z`) or an explicit offset, which is stored as the same instant. A
     * value carrying no zone is read as UTC, not as event-local wall clock (AIRLST-5311).
     */
    starts_at?: string
    /** Same instant semantics as `starts_at`. */
    ends_at?: string
    quantity?: number
    /**
     * Reservation-scoped extended field values, keyed by field key. Only keys defined on the
     * bookable group for the `bookableReservation` model are accepted.
     */
    extended_fields?: object
  }>
}

interface CreateReservationResponseInterface {
  data: {
    reservation: ReservationInterface
  }
}

interface CreateOrderInterface {
  booking_id: string
}

interface OrderLineItemInterface {
  /** Must belong to a bookable group of this event. */
  addon_id: string
  /**
   * Required unless the add-on has a FIXED availability type, which has no date window. For a
   * slot-based FLEXIBLE add-on this must be the start of one slot — a range spanning several slots
   * is rejected, so send one entry per slot.
   *
   * An **absolute instant**, never event-local wall clock. Send UTC (`2026-06-03T09:00:00Z`) or an
   * explicit offset (`2026-06-03T11:00:00+02:00`), which is stored as the same instant; a value
   * carrying no zone at all is read as UTC. To book a wall-clock time, convert it from the event
   * timezone first — `listAvailabilities()` returns it as `data.timezone`, and it is also on
   * `EventInterface`. Sending `23:00` for a 23:00 event-local slot in a UTC+2 event books a
   * different slot, or none (AIRLST-5311).
   */
  start_at?: string
  /**
   * Required unless the add-on has a FIXED availability type. Must be the end of the same slot.
   * Same instant semantics as `start_at`.
   */
  end_at?: string
  quantity: number
  /**
   * Reservation-scoped extended field values, keyed by field key. Only keys defined on the
   * add-on's bookable group for the `bookableReservation` model are accepted, and each value is
   * validated against its field definition. For NIGHTS add-ons the values are written to every
   * per-night reservation.
   */
  extended_fields?: object
}

/**
 * Allocates one or more add-ons in a single request. Entries are independent, so one call may book
 * several slots of a slot-based FLEXIBLE add-on (e.g. 20 hourly shifts), book non-contiguous slots,
 * mix different add-ons and use a different quantity per entry.
 *
 * The payload is applied all-or-nothing: if any entry is invalid or unavailable, nothing is held and
 * the 422 names the rejected entry ("Line item {index}: …"). At most 50 entries per request.
 */
interface AddOrderLineItemsInterface {
  guest_code: string
  line_items: Array<OrderLineItemInterface>
}

/**
 * @deprecated Single-item body kept for backwards compatibility. Pass `line_items` instead — it
 * accepts the same fields per entry and allocates any number of them in one request.
 */
interface AddOrderLineItemLegacyInterface extends OrderLineItemInterface {
  guest_code: string
}

type AddOrderLineItemInterface =
  | AddOrderLineItemsInterface
  | AddOrderLineItemLegacyInterface

interface CreateOrderResponseInterface {
  data: OrderInterface
}

interface ListOrdersResponseInterface {
  data: Array<OrderInterface>
}

interface ShowOrderResponseInterface {
  data: OrderInterface
}

interface AddOrderLineItemResponseInterface {
  data: {
    /**
     * Every created reservation id, flat and in submission order. An entry contributes more than one
     * id when the add-on fans out (NIGHTS: one reservation per night).
     */
    reservation_ids: Array<string>
    /** The created reservations grouped by the submitted entry they belong to. */
    line_items: Array<{
      /** Position of the entry in the submitted `line_items` array. */
      index: number
      reservation_ids: Array<string>
    }>
  }
}

interface BulkDeleteOrderLineItemsInterface {
  /**
   * The line items to delete, 1–100 unique ids, each belonging to this order. Read them from
   * `getOrder()`, whose `line_items` carry the `id`, `option_from` and `option_to` to pick a range
   * against. Use this instead of one `deleteOrderLineItem()` call per slot to clear a whole time
   * range at once.
   */
  line_item_ids: Array<string>
}

interface BulkDeleteOrderLineItemsResponseInterface {
  data: {
    /**
     * Every deleted line item id. Names more ids than the request when a NIGHTS add-on releases the
     * whole contiguous stay one of the ids belonged to, so this — not the request — is the
     * authoritative list of what was removed.
     */
    deleted_line_item_ids: Array<string>
    /** Number of entries in `deleted_line_item_ids`. */
    deleted_count: number
  }
}

export interface CancelOrderLinesInterface {
  /** How the money goes back. Must be one of `refund_methods` in `getOrder()`. */
  method: RefundMethodType
  /** The lines to cancel, at least one. Each line of the order appears once. */
  lines: Array<{
    /** The `id` of a line in `getOrder()`. */
    line_item_id: string
    /** The quantity to cancel, at least 1, at most the line's `refundable_quantity`. */
    quantity: number
    /**
     * The full open gross amount of `quantity`, in minor units of the order currency. For the whole
     * `refundable_quantity` this is the line's `refundable_amount_in_minor_unit`. A partial amount
     * is refused with 422.
     */
    amount_in_minor_unit: number
    /**
     * The reservations (holders) to release. May leave out a quantity that a guest cancel released
     * already.
     */
    reservation_ids?: Array<string>
    /** Limits the holders to one guest. */
    guest_id?: string | null
  }>
  /**
   * Declines the guests whose tickets the cancellation cancels, as a status change in the Suite
   * does (no status email). A guest whose add-on alone is cancelled is not declined. Default false.
   */
  decline_guests?: boolean
  /** Sends the cancellation invoice to the guest by email. Default false. */
  notify_guest?: boolean
  /**
   * `refund_without_document.id` from `getOrder()`, to link that refund to this cancellation.
   * Requires the method `outside_airlst`.
   */
  external_refund_row_id?: string | null
}

interface CancelOrderLinesResponseInterface {
  /** The cancellation invoice: an order of type `refund` with negative totals and lines. */
  data: OrderInterface
}

interface AssignBookablesInterface {
  guests: 'all' | Array<string>
  filters?: {
    status?:
      | 'listed'
      | 'invited'
      | 'requested'
      | 'waitlisted'
      | 'confirmed'
      | 'cancelled'
      | 'declined'
      | 'unpaid'
      | 'checkout'
    guest_group_id?: string
  }
  bookable_group_id: string
  selected_bookable_objects: Array<string>
  selected_slots?: Array<{
    bookable_id: string
    start_at: string
    end_at: string
  }>
  start_date?: string
  end_date?: string
}
