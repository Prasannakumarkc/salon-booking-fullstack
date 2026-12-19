package com.prasanna.exception;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.ResponseStatus;

/** Thrown when a salon does not exist; answered as HTTP 404 instead of 500. */
@ResponseStatus(HttpStatus.NOT_FOUND)
public class SalonNotFoundException extends RuntimeException {
    public SalonNotFoundException(String message) {
        super(message);
    }
}
