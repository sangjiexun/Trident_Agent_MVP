import type { ApiEvent, PriceUpdate } from '../../shared/types/trident'

type Payload = ApiEvent | PriceUpdate
type Subscriber = (payload: Payload) => void

class TridentEventBus {
  private readonly subscribers = new Set<Subscriber>()

  subscribe(subscriber: Subscriber): () => void {
    this.subscribers.add(subscriber)
    return () => this.subscribers.delete(subscriber)
  }

  publishDecision(decision: ApiEvent): void {
    this.publish(decision)
  }

  publishPrice(price: PriceUpdate): void {
    this.publish(price)
  }

  get clientCount(): number {
    return this.subscribers.size
  }

  private publish(payload: Payload): void {
    this.subscribers.forEach((subscriber) => subscriber(payload))
  }
}

export const eventBus = new TridentEventBus()
