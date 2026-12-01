export type User = {
  id: string;
  email: string;
  full_name: string;
  email_verified: boolean;
  phone_number: string | null;
  phone_verified: boolean;
};

export type Business = {
  id: string;
  name: string;
  business_type: string;
  workflow_mode: string;
  whatsapp_priority: string;
  slug: string;
  timezone: string;
  currency: string;
  status: string;
  role: string;
  created_at: string;
};

export type Booking = {
  id: string;
  booking_reference: string;
  customer_id: string;
  customer_name?: string;
  status: string;
  starts_at: string;
  ends_at: string;
  total_amount: string | number;
  currency: string;
  segments: Array<{
    id: string;
    service_name: string;
    starts_at: string;
    ends_at: string;
    duration_minutes: number;
    price_amount: string | number;
  }>;
};

export type Customer = {
  id: string;
  business_id: string;
  display_name: string;
  email: string | null;
  phone_e164: string | null;
  notes: string | null;
  created_at: string;
  visits: number;
  lifetime_value: string | number;
};

export type BusinessReport = {
  business_id: string;
  currency: string;
  period: string;
  bookings_total: number;
  bookings_confirmed: number;
  bookings_held: number;
  bookings_cancelled: number;
  confirmed_booking_value: string | number;
  project_count: number;
  project_quoted_value: string | number;
  project_amount_recorded_paid: string | number;
  project_outstanding_value: string | number;
  daily_activity: Array<{ date: string; bookings: number; confirmed_bookings: number }>;
};

export type Service = {
  id: string;
  name: string;
  description: string | null;
  duration_minutes: number;
  price_amount: string | number;
  requires_employee: boolean;
  status: string;
};

export type TeamMember = {
  id: string;
  display_name: string;
  email: string | null;
  phone_e164: string | null;
  employee_code: string | null;
  status: string;
};

export type BusinessResource = {
  id: string;
  name: string;
  resource_type: string;
  capacity: number;
  description: string | null;
  status: string;
};

export type AvailabilitySlot = {
  starts_at: string;
  ends_at: string;
  employee_id: string | null;
  employee_name: string | null;
};

export type AvailabilityResponse = {
  date: string;
  timezone: string;
  slots: AvailabilitySlot[];
};
