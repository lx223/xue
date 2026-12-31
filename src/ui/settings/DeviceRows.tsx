// Settings about this device: tools for testing Pip, and deleting a child's progress.
import {
  AlertDialog,
  AlertDialogBackdrop,
  AlertDialogClose,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@ui-sdk/react/alert-dialog";
import { Button } from "@ui-sdk/react/button";
import { toast } from "@ui-sdk/react/toast";
import { useState } from "react";
import { PLAIN } from "../../core/pip/decorations";
import { DAY } from "../../core/util/clock";
import { setLook } from "../pip-look";
import { services } from "../services";
import { clearTimes } from "../time/learning-time";
import { Row } from "./rows";

const today = () => new Date(services.clock.now()).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" });

export function TestingRow({ onMoved }: { onMoved: () => void }) {
  const ahead = Math.round(services.clock.offset / DAY);
  const [open, setOpen] = useState(ahead !== 0); // a moved clock is easy to forget
  const move = (days: number | null) => {
    services.clock.offset = days === null ? 0 : services.clock.offset + days * DAY;
    onMoved();
    toast(days === null ? "Clock reset to today" : `Jumped ${days} day${days > 1 ? "s" : ""} ahead`, { description: `App date is now ${today()}.` });
  };
  return (
    <Row
      label="Testing tools"
      about={ahead ? `Pip's clock is ${ahead} day${ahead === 1 ? "" : "s"} ahead, at ${today()}.` : "Jump ahead in time, to see re-checks come due."}
      more={
        open && (
          <div className="gu-row">
            {[1, 2, 7].map((d) => (
              <Button key={d} className="gu-button" onClick={() => move(d)}>
                +{d} day{d > 1 ? "s" : ""}
              </Button>
            ))}
            <Button className="gu-button" disabled={!ahead} onClick={() => move(null)}>
              Reset clock
            </Button>
          </div>
        )
      }
    >
      <Button className="gu-button" aria-expanded={open} aria-label={open ? "Close testing tools" : "Open testing tools"} onClick={() => setOpen(!open)}>
        {open ? "Close" : "Open"}
      </Button>
    </Row>
  );
}

export function DeleteRow({ childName, onDeleted }: { childName: string; onDeleted: () => void }) {
  return (
    <Row label="Start again" about={`Deletes everything ${childName} has learnt. These settings stay.`}>
      <AlertDialog>
        <AlertDialogTrigger className="gu-button gu-danger">Delete all progress</AlertDialogTrigger>
        <AlertDialogBackdrop className="gu-backdrop" />
        <AlertDialogContent className="gu-dialog">
          <AlertDialogTitle>Delete all of {childName}'s progress?</AlertDialogTitle>
          <AlertDialogDescription>
            Everything Pip knows about what {childName} has learnt on this device, and for how long, will be deleted. This can't be undone.
          </AlertDialogDescription>
          <div className="gu-row gu-dialog-actions">
            <AlertDialogClose className="gu-button">Cancel</AlertDialogClose>
            <AlertDialogClose
              value="confirm"
              className="gu-button gu-danger-solid"
              onClick={() => {
                services.log.clear();
                clearTimes();
                services.clock.offset = 0;
                setLook(PLAIN);
                onDeleted();
                toast("Progress deleted");
              }}
            >
              Delete progress
            </AlertDialogClose>
          </div>
        </AlertDialogContent>
      </AlertDialog>
    </Row>
  );
}
