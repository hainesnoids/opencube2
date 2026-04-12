export type responseCode = number;

// these codes WILL CHANGE in the future keep that in mind
export const responseCodeDefs = {
    0: "OK",
    1: "Error",
    2: "Success, but the server handled an error",
    3: "Bad Request",
    4: "Authentication Required",
    5: "Serious Error",
    6: "Catastrophic Error",
    7: "Request Cancelled",
    8: "Server Rejected For an Unknown Reason",
    9: "jordanSpammer (Too Many Requests)",
    101: "Track does not have cover art, otherwise success",
    102: "Failed to process cover art, otherwise success"
}