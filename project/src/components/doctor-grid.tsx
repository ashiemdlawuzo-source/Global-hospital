import { useState } from 'react';
import { DoctorCard } from '@/components/doctor-card';
import { BookingModal } from '@/components/booking-modal';
import type { Doctor } from '@/types/marketplace';

export function DoctorGrid({ doctors }: { doctors: Doctor[] }) {
  const [bookingDoctor, setBookingDoctor] = useState<Doctor | null>(null);

  return (
    <>
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {doctors.map((doctor) => (
          <DoctorCard key={doctor.id} doctor={doctor} onBook={setBookingDoctor} />
        ))}
      </div>
      {bookingDoctor && (
        <BookingModal
          key={bookingDoctor.id}
          doctor={bookingDoctor}
          onClose={() => setBookingDoctor(null)}
        />
      )}
    </>
  );
}
