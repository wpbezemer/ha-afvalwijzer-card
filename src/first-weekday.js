import { getWeekStartByLocale } from 'weekstart';

const WEEKDAYS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];

// Day number (0 = Sunday) of "First day of the week" in the user's Home Assistant profile.
// "language" is the profile's Auto setting. It is resolved the way Home Assistant's frontend does it.
export function firstWeekdayIndex(locale) {
  if (locale.first_weekday === 'language') {
    if ('weekInfo' in Intl.Locale.prototype) {
      return new Intl.Locale(locale.language).weekInfo.firstDay % 7;
    }
    return getWeekStartByLocale(locale.language) % 7;
  }
  const index = WEEKDAYS.indexOf(locale.first_weekday);
  return index === -1 ? 1 : index;
}
