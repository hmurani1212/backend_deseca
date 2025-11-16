/*
*
*	You can configure different keys, secrets specifically related to this 
*   application, for example any hard coded API keys.
*
**********/

const meta_webhook_verify_token = process.env.META_WEBHOOK_VERIFY_TOKEN || "123";

export {
    meta_webhook_verify_token
};

export default {
    meta_webhook_verify_token
};

