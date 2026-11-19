export const getVietnamWeekStart = (now = new Date()) => {
    const shifted = new Date(now.getTime() + (7 * 60 * 60 * 1000))
    shifted.setUTCHours(0, 0, 0, 0)
    const mondayOffset = (shifted.getUTCDay() + 6) % 7
    shifted.setUTCDate(shifted.getUTCDate() - mondayOffset)
    return new Date(shifted.getTime() - (7 * 60 * 60 * 1000))
}

export const isCurrentVietnamWeek = (date: Date, now = new Date()) =>
    date.getTime() >= getVietnamWeekStart(now).getTime()
