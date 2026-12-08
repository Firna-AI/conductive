//! Image request fields preserve their optional wire forms.

use cnd_runner_interface::tools::images::GenerateImageRequest;
use serde_json::json;

#[test]
fn image_request_preserves_model_and_resend_wire_forms() -> Result<(), serde_json::Error> {
    let request: GenerateImageRequest = serde_json::from_value(json!({
        "prompt": "A red cube",
    }))?;
    assert!(!request.resend);
    assert_eq!(
        serde_json::to_value(request)?,
        json!({"prompt": "A red cube"})
    );

    let request: GenerateImageRequest = serde_json::from_value(json!({
        "prompt": "A red cube",
        "resend": true,
    }))?;
    assert!(request.resend);
    assert_eq!(
        serde_json::to_value(request)?,
        json!({"prompt": "A red cube", "resend": true})
    );

    let request: GenerateImageRequest = serde_json::from_value(json!({
        "prompt": "A red cube",
        "model": "gpt-image-2.6-flare",
    }))?;
    assert_eq!(
        serde_json::to_value(request)?,
        json!({"prompt": "A red cube", "model": "gpt-image-2.6-flare"})
    );
    Ok(())
}
