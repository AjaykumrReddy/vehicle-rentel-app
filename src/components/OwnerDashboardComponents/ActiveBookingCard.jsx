import React from 'react';
import BookingRequestCard from './BookingRequestCard';

export default function ActiveBookingCard({ item, onChat, onStart, onComplete }) {
  return <BookingRequestCard item={item} onChat={onChat} onStart={onStart} onComplete={onComplete} active />;
}
