import { Instrument } from "@/components/instrument/instrument";

/**
 * The moment a request arrives: the Instrument stands open, in warm light, and is still.
 * The text is the message; the Instrument is decoration.
 */
export function ReceivedMoment({ who }: { who: string | null }) {
  return (
    <div
      role="status"
      className="liquid-glass reveal flex items-center gap-4 overflow-hidden rounded-[22px] py-3 pr-5 pl-2"
    >
      <Instrument state="complete" className="-my-4 size-20 shrink-0" />
      <div>
        <p className="font-display text-title font-light text-bone-50">Received.</p>
        <p className="mt-0.5 text-body-sm text-bone-300">
          {who
            ? `${who} has it and will be in touch.`
            : "Your concierge has it and will be in touch."}
        </p>
      </div>
    </div>
  );
}
