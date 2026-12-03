import React from 'react';
import BookingRequestCard from './BookingRequestCard';

export default function ActiveBookingCard({ item, onChat }) {
  return <BookingRequestCard item={item} onChat={onChat} active />;
}
