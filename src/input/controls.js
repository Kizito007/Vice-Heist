/**
 * @typedef {{throttle:number, brake:number, steer:number, handbrake:boolean, nitro:boolean}} Controls
 * Every driver (keyboard, gamepad, touch, police, test bot) produces this object.
 */
/** @returns {Controls} */
export const idle = () => ({ throttle: 0, brake: 0, steer: 0, handbrake: false, nitro: false });
