import React from 'react';
import BookingRequestCard from './BookingRequestCard';

export default function ActiveBookingCard({ item, onChat, onStart, onComplete, onExtend, onNoShow, onCancel }) {
  return <BookingRequestCard item={item} onChat={onChat} onStart={onStart} onComplete={onComplete} onExtend={onExtend} onNoShow={onNoShow} onCancel={onCancel} active />;
}
