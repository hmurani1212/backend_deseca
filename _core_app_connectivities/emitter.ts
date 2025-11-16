import { EventEmitter } from 'events';

/**
 * Global Event Emitter instance
 * Used for event-driven architecture throughout the application
 */
const eventEmitter = new EventEmitter();

export default eventEmitter;
