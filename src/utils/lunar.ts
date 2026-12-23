import KoreanLunarCalendar from 'korean-lunar-calendar';
import { Employee, BirthdayPerson, getEmployeeStatus, hasBirthday } from '../types';

export interface SolarConversionResult {
  solar_year: number;
  solar_month: number;
  solar_day: number;
  is_valid: boolean;
}

/**
 * Converts a lunar birthday (month, day) into its solar equivalent for a specific target year.
 * By default, uses regular (평달) lunar month.
 */
export function convertLunarToSolar(
  targetYear: number,
  lunarMonth: number,
  lunarDay: number
): SolarConversionResult {
  try {
    const calendar = new KoreanLunarCalendar();
    // setLunarDate(year, month, day, isLeapMonth)
    const success = calendar.setLunarDate(targetYear, lunarMonth, lunarDay, false);
    if (!success) {
      return {
        solar_year: targetYear,
        solar_month: lunarMonth,
        solar_day: lunarDay,
        is_valid: false,
      };
    }
    const solar = calendar.getSolarCalendar();
    return {
      solar_year: solar.year,
      solar_month: solar.month,
      solar_day: solar.day,
      is_valid: true,
    };
  } catch (err) {
    console.error('Lunar conversion error:', err);
    return {
      solar_year: targetYear,
      solar_month: lunarMonth,
      solar_day: lunarDay,
      is_valid: false,
    };
  }
}

/**
 * Filter and compute birthdays for a specific year and month.
 * Sorted in ascending order of solar day.
 */
export function getBirthdaysForMonth(
  employees: Employee[],
  targetYear: number,
  targetMonth: number
): BirthdayPerson[] {
  const list: BirthdayPerson[] = [];

  for (const emp of employees) {
    if (getEmployeeStatus(emp) !== 'active') continue;
    if (!hasBirthday(emp)) continue;

    const birthMonth = emp.birth_month as number;
    const birthDay = emp.birth_day as number;

    if (emp.birth_type === 'solar') {
      if (birthMonth === targetMonth) {
        list.push({
          employee: emp,
          solar_month: birthMonth,
          solar_day: birthDay,
          solar_date_str: `${targetYear}-${String(birthMonth).padStart(2, '0')}-${String(birthDay).padStart(2, '0')}`,
          display_date: `${birthMonth}월 ${birthDay}일`,
          is_lunar: false,
        });
      }
    } else {
      // Lunar birthday
      const converted = convertLunarToSolar(targetYear, birthMonth, birthDay);
      if (converted.is_valid) {
        if (converted.solar_month === targetMonth) {
          list.push({
            employee: emp,
            solar_month: converted.solar_month,
            solar_day: converted.solar_day,
            solar_date_str: `${converted.solar_year}-${String(converted.solar_month).padStart(2, '0')}-${String(converted.solar_day).padStart(2, '0')}`,
            display_date: `${converted.solar_month}월 ${converted.solar_day}일`,
            is_lunar: true,
            lunar_original_str: `음력 ${emp.birth_month}월 ${emp.birth_day}일`,
          });
        }
      } else {
        // Range error or conversion failure fallback
        if (emp.birth_month === targetMonth) {
          list.push({
            employee: emp,
            solar_month: emp.birth_month,
            solar_day: emp.birth_day,
            solar_date_str: `${targetYear}-${String(emp.birth_month).padStart(2, '0')}-${String(emp.birth_day).padStart(2, '0')}`,
            display_date: `${emp.birth_month}월 ${emp.birth_day}일`,
            is_lunar: true,
            lunar_original_str: `음력 ${emp.birth_month}월 ${emp.birth_day}일 (변환불가)`,
            is_out_of_range: true,
          });
        }
      }
    }
  }

  // Sort ascending by solar day
  list.sort((a, b) => {
    if (a.solar_day !== b.solar_day) {
      return a.solar_day - b.solar_day;
    }
    return a.employee.name.localeCompare(b.employee.name, 'ko');
  });

  return list;
}
