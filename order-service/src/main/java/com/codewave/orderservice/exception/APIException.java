package com.codewave.orderservice.exception;

import com.codewave.orderservice.util.CustomErrorResponse;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.springframework.http.HttpStatus;


@Setter
@Getter
public class APIException extends RuntimeException{
    private CustomErrorResponse errorResponse;
    private String message;
    private HttpStatus status;
    public APIException(String message){
        this.message = message;
    }

    public APIException(String message, HttpStatus status){
        this.message = message;
        this.status = status;
    }

    public APIException(CustomErrorResponse errorResponse){
        if(errorResponse != null){
            this.message = errorResponse.getErrorMessage();
            this.status = errorResponse.getStatus();
        }else{
            this.message = "No error message available from feign client";
            this.status = HttpStatus.SERVICE_UNAVAILABLE;
        }

    }

}
