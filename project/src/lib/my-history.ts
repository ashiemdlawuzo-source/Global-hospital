import { supabase } from '@/lib/supabase';
import { getActorId } from '@/lib/actor';

export interface OrderItem {
  productId: string;
  name: string;
  quantity: number;
  pricePi: number;
  sellerName?: string | null;
  sellerCountry?: string | null;
  chemistryId?: string | null;
  deliveryMethod?: 'courier' | 'pickup';
  deliveryFeePi?: number;
}

export interface QueryResponse<T> {
  data: T[] | null;
  error: { message: string } | null;
}

export interface SaveOrderInput {
  paymentId: string;
  txid: string;
  items: OrderItem[];
  totalPi: number;
  deliveryAddress: string;
  deliveryCountry: string;
  deliveryMethod: 'courier' | 'pickup';
  deliveryFeePi: number;
  expectedDeliveryAt: string;
}

export interface OrderRecord {
  id: string;
  payment_id: string;
  txid: string | null;
  items: OrderItem[];
  total_pi: number;
  status: string;
  created_at: string;
  delivery_address: string;
  delivery_country: string;
  delivery_method: 'courier' | 'pickup' | string;
  delivery_fee_pi: number;
  expected_delivery_at: string | null;
}

export interface BookingRecord {
  id: string;
  doctor_name: string;
  doctor_id: string;
  doctor_country: string;
  patient_name: string;
  scheduled_at: string;
  txid: string | null;
  amount_pi: number;
  status: string;
  escrow_status: string;
  expires_at: string | null;
}

export interface DoctorDashboardBooking {
  id: string;
  doctor_name: string;
  doctor_id: string;
  doctor_country: string;
  patient_id: string;
  patient_name: string;
  scheduled_at: string;
  txid: string | null;
  amount_pi: number;
  status: string;
  escrow_status: string;
  expires_at: string | null;
  created_at: string;
}

export async function saveOrder(input: SaveOrderInput): Promise<string | null> {
  const { error } = await supabase.from('orders').insert({
    actor_id: getActorId(),
    payment_id: input.paymentId,
    txid: input.txid,
    items: input.items,
    total_pi: input.totalPi,
    delivery_address: input.deliveryAddress,
    delivery_country: input.deliveryCountry,
    delivery_method: input.deliveryMethod,
    delivery_fee_pi: input.deliveryFeePi,
    expected_delivery_at: input.expectedDeliveryAt,
  });
  return error ? error.message : null;
}

export async function fetchMyOrders(): Promise<QueryResponse<OrderRecord>> {
  const { data, error } = await supabase.rpc('get_my_orders', { p_actor_id: getActorId() });
  if (error) return { data: null, error: { message: error.message } };
  if (!Array.isArray(data)) return { data: null, error: { message: 'Unexpected response while loading orders.' } };
  return {
    data: data.map((row) => ({
      ...row,
      total_pi: Number(row.total_pi),
      delivery_fee_pi: Number(row.delivery_fee_pi) || 0,
    })) as OrderRecord[],
    error: null,
  };
}

export async function cancelBooking(bookingId: string): Promise<string | null> {
  const { data, error } = await supabase.rpc('cancel_booking', {
    p_booking_id: bookingId,
    p_actor_id: getActorId(),
  });
  if (error) return error.message;
  if (data !== 'cancelled') return 'Could not cancel this booking.';
  return null;
}

export async function acceptBooking(bookingId: string): Promise<string | null> {
  const { data, error } = await supabase.rpc('accept_booking', {
    p_booking_id: bookingId,
    p_actor_id: getActorId(),
  });
  if (error) return error.message;
  if (data !== 'accepted') return 'Could not accept this booking.';
  return null;
}

export async function declineBooking(bookingId: string): Promise<string | null> {
  const { data, error } = await supabase.rpc('decline_booking', {
    p_booking_id: bookingId,
    p_actor_id: getActorId(),
  });
  if (error) return error.message;
  if (data !== 'declined') return 'Could not decline this booking.';
  return null;
}

export async function fetchMyBookings(): Promise<QueryResponse<BookingRecord>> {
  const { data, error } = await supabase.rpc('get_my_bookings', { p_actor_id: getActorId() });
  if (error) return { data: null, error: { message: error.message } };
  if (!Array.isArray(data)) return { data: null, error: { message: 'Unexpected response while loading bookings.' } };
  return {
    data: data.map((row) => ({ ...row, amount_pi: Number(row.amount_pi) })) as BookingRecord[],
    error: null,
  };
}

export interface EscrowCronStatus {
  last_ran_at: string | null;
  expired_count: number;
  released_count: number;
  success: boolean;
  error_message: string | null;
}

export async function fetchEscrowCronStatus(): Promise<{ data: EscrowCronStatus | null; error: string | null }> {
  const { data, error } = await supabase.rpc('get_escrow_cron_status');
  if (error) return { data: null, error: error.message };
  if (!data || (Array.isArray(data) && data.length === 0)) return { data: null, error: null };
  const row = Array.isArray(data) ? data[0] : data;
  return {
    data: {
      last_ran_at: row.last_ran_at ?? null,
      expired_count: row.expired_count ?? 0,
      released_count: row.released_count ?? 0,
      success: row.success ?? true,
      error_message: row.error_message ?? null,
    },
    error: null,
  };
}

export async function fetchDoctorDashboardBookings(): Promise<QueryResponse<DoctorDashboardBooking>> {
  const { data, error } = await supabase.rpc('get_doctor_dashboard_bookings', { p_actor_id: getActorId() });
  if (error) return { data: null, error: { message: error.message } };
  if (!Array.isArray(data)) return { data: null, error: { message: 'Unexpected response while loading dashboard.' } };
  return {
    data: data.map((row) => ({ ...row, amount_pi: Number(row.amount_pi) })) as DoctorDashboardBooking[],
    error: null,
  };
}
