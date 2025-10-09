/* eslint-disable @typescript-eslint/no-explicit-any */

export const getErrorMessage = (response: any) => {
  if (response.message) {
    if (Array.isArray(response.message)) {
      return formatErrorMessage(response.message[0]);
    }

    return formatErrorMessage(response.message);
  }

  return 'Unknown error occured.';
};

const formatErrorMessage = (message: string) => {
  // Capitalize the first character of the message
  return message.charAt(0).toUpperCase() + message.slice(1);
};
