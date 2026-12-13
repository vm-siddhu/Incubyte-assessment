import { NextFunction, Request, Response, Router } from 'express';
import { BookingService } from '../services/bookingService';

function getParam(value: string | string[]): string {
  return Array.isArray(value) ? value[0] : value;
}

/**
 * Creates protected Express router for user booking history and cancellations.
 */
export function createBookingRouter(bookingService: BookingService): Router {
  const router = Router();

  router.get('/me', (req: Request, res: Response, next: NextFunction) => {
    try {
      const bookings = bookingService.listUserBookings(req.user!.sub);
      res.json({ bookings });
    } catch (error) {
      next(error);
    }
  });

  router.post('/:id/cancel', (req: Request, res: Response, next: NextFunction) => {
    try {
      const result = bookingService.cancelBooking(req.user!.sub, getParam(req.params.id));
      res.json(result);
    } catch (error) {
      next(error);
    }
  });

  return router;
}
