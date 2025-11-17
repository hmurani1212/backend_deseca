/**
 * Date utility functions for Pakistan local time
 * All dates in the system should use Pakistan timezone (Asia/Karachi)
 */

class date_util {
  /**
   * Convert a timestamp to Pakistan local time components and ISO string.
   * @param timestamp_ms The timestamp in milliseconds or Date object.
   * @returns An object containing isoPK string, day_of_week (0=Sunday, 6=Saturday), and hour_of_day (Pakistan local).
   */
  convertToPKTime(timestamp_ms: number | Date) {
    // Convert to milliseconds if Date object
    const ts = timestamp_ms instanceof Date ? timestamp_ms.getTime() : timestamp_ms;
    
    // Convert timestamp to Pakistan local date/time
    const pkString = new Date(ts).toLocaleString("en-US", {
      timeZone: "Asia/Karachi",
      hour12: false
    });

    const pkDate = new Date(pkString);

    // Helper for formatting
    const pad = (n: number): string => n.toString().padStart(2, "0");

    // Build ISO-like Pakistan time format
    const year = pkDate.getFullYear();
    const month = pad(pkDate.getMonth() + 1);
    const day = pad(pkDate.getDate());
    const hour = pad(pkDate.getHours());
    const minute = pad(pkDate.getMinutes());
    const second = pad(pkDate.getSeconds());
    const ms = pkDate.getMilliseconds().toString().padStart(3, "0");

    const isoPK = `${year}-${month}-${day}T${hour}:${minute}:${second}.${ms}Z`;

    // Numeric day_of_week (0 = Sunday → 6 = Saturday)
    const day_of_week: number = pkDate.getDay();

    // Hour of day
    const hour_of_day: number = pkDate.getHours();

    return {
      isoPK,
      day_of_week,
      hour_of_day,
      pkDate, // Also return pkDate for calculations
    };
  }

  /**
   * Get current Pakistan time as Date object
   * @returns Date object representing current Pakistan local time
   */
  getCurrentPKTime(): Date {
    const ts = Date.now();
    const result = this.convertToPKTime(ts);
    return new Date(result.isoPK);
  }

  /**
   * Get date range for last N days in Pakistan time
   * @param days Number of days to go back
   * @returns Object with start_date and end_date as Date objects in Pakistan time format
   */
  getDateRangePKTime(days: number): { start_date: Date; end_date: Date } {
    const now = Date.now();
    const currentPK = this.convertToPKTime(now);
    const currentPKDate = new Date(currentPK.isoPK);

    // Calculate start date (N days ago) - start of day
    const startPKDate = new Date(currentPKDate);
    startPKDate.setDate(startPKDate.getDate() - days);
    startPKDate.setHours(0, 0, 0, 0);
    const startResult = this.convertToPKTime(startPKDate);
    const start_date = new Date(startResult.isoPK);

    // End date (today) - end of day
    const endPKDate = new Date(currentPKDate);
    endPKDate.setHours(23, 59, 59, 999);
    const endResult = this.convertToPKTime(endPKDate);
    const end_date = new Date(endResult.isoPK);

    return {
      start_date,
      end_date,
    };
  }

  /**
   * Get start of day in Pakistan time
   * @param date Optional date, defaults to today
   * @returns Date object representing start of day in Pakistan time
   */
  getStartOfDayPKTime(date?: Date): Date {
    const ts = date ? date.getTime() : Date.now();
    const result = this.convertToPKTime(ts);
    const pkDate = new Date(result.isoPK);
    pkDate.setHours(0, 0, 0, 0);
    const startResult = this.convertToPKTime(pkDate);
    return new Date(startResult.isoPK);
  }

  /**
   * Get end of day in Pakistan time
   * @param date Optional date, defaults to today
   * @returns Date object representing end of day in Pakistan time
   */
  getEndOfDayPKTime(date?: Date): Date {
    const ts = date ? date.getTime() : Date.now();
    const result = this.convertToPKTime(ts);
    const pkDate = new Date(result.isoPK);
    pkDate.setHours(23, 59, 59, 999);
    const endResult = this.convertToPKTime(pkDate);
    return new Date(endResult.isoPK);
  }
}

export default new date_util();

