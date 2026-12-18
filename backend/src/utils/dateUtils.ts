export const calculateReviewDates = (joiningDate: Date) => {
  const month1ReviewDate = new Date(joiningDate);
  month1ReviewDate.setMonth(month1ReviewDate.getMonth() + 1);
  
  const month2ReviewDate = new Date(joiningDate);
  month2ReviewDate.setMonth(month2ReviewDate.getMonth() + 2);
  
  const month3ReviewDate = new Date(joiningDate);
  month3ReviewDate.setMonth(month3ReviewDate.getMonth() + 3);
  
  const probationEndDate = new Date(joiningDate);
  probationEndDate.setMonth(probationEndDate.getMonth() + 3);
  
  return {
    month1ReviewDate,
    month2ReviewDate,
    month3ReviewDate,
    probationEndDate,
  };
};

export const isReviewOverdue = (dueDate: Date): boolean => {
  return new Date() > dueDate;
};

export const daysUntilDate = (targetDate: Date): number => {
  const today = new Date();
  const diff = targetDate.getTime() - today.getTime();
  return Math.ceil(diff / (1000 * 60 * 60 * 24));
};

export const addWorkingDays = (startDate: Date, days: number): Date => {
  const result = new Date(startDate);
  let addedDays = 0;
  
  while (addedDays < days) {
    result.setDate(result.getDate() + 1);
    // Skip weekends (0 = Sunday, 6 = Saturday)
    if (result.getDay() !== 0 && result.getDay() !== 6) {
      addedDays++;
    }
  }
  
  return result;
};
