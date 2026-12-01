import type { Event } from '../domain/event';
import type { Reservation, ReservationStatus } from '../domain/reservation';

export type EventDto = {
  id: string;
  title: string;
  description: string | null;
  capacity: number;
  remainingSeats: number;
  startsAt: Date;
  endsAt: Date;
  reservationOpensAt: Date;
  reservationClosesAt: Date;
};

export type ReservationDto = {
  id: string;
  eventId: string;
  userId: string;
  status: ReservationStatus;
  reservedAt: Date;
  canceledAt: Date | null;
};

export type MyReservationDto = ReservationDto & {
  event: { id: string; title: string; startsAt: Date; endsAt: Date };
};

export const toEventDto = (event: Event, activeReservationCount: number): EventDto => ({
  ...event.toProps(),
  remainingSeats: event.remainingSeats(activeReservationCount),
});

export const toReservationDto = (reservation: Reservation): ReservationDto => reservation.toProps();
