const httpDateFormatter = new Intl.DateTimeFormat('en-US', {
  hour12: false,
  timeZone: 'UTC',
  weekday: 'short',
  year: 'numeric',
  month: 'short',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
});

const formatDate = (date: Temporal.ZonedDateTime | Temporal.Instant) => {
  const parts = httpDateFormatter.formatToParts(date.epochMilliseconds);
  const findPart = (partType: Intl.DateTimeFormatPartTypes) => {
    const result = parts.find((part) => part.type === partType);
    if (!result || !result.value) {
      throw new Error(`Missing part type: ${partType}`);
    }
    return result.value;
  };
  return (
    findPart('weekday') +
    ', ' +
    findPart('day') +
    ' ' +
    findPart('month') +
    ' ' +
    findPart('year') +
    ' ' +
    findPart('hour') +
    ':' +
    findPart('minute') +
    ':' +
    findPart('second') +
    ' GMT'
  );
};

export default formatDate;
