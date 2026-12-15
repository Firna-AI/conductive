//! A signal shared by the image request and the file publisher.

use tokio::sync::watch;

use crate::error::{Error, Result};

#[derive(Clone, Copy, Default, PartialEq, Eq)]
enum State {
    #[default]
    Pending,
    Cancelled,
    Publishing,
}

/// Cancellation of one image request up to the start of atomic publication.
#[derive(Clone, Default)]
pub struct ImageCancellation(watch::Sender<State>);

impl ImageCancellation {
    pub(crate) fn cancel(&self) {
        self.end_pending(State::Cancelled);
    }

    pub(crate) fn is_cancelled(&self) -> bool {
        *self.0.borrow() == State::Cancelled
    }

    pub(crate) async fn cancelled(&self) {
        let mut receiver = self.0.subscribe();
        let _ = receiver.wait_for(|state| *state == State::Cancelled).await;
    }

    /// Check cancellation before work that can still be stopped.
    pub fn check(&self) -> Result<()> {
        if self.is_cancelled() {
            return Err(Error::ImageCancelled);
        }
        Ok(())
    }

    /// Claim publication after writing the temporary file.
    pub fn begin_publish(&self) -> Result<()> {
        if self.end_pending(State::Publishing) {
            return Ok(());
        }
        Err(Error::ImageCancelled)
    }

    fn end_pending(&self, next: State) -> bool {
        self.0.send_if_modified(|state| {
            if *state != State::Pending {
                return false;
            }
            *state = next;
            true
        })
    }
}
