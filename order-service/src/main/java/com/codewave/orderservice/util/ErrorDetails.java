package com.codewave.orderservice.util;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDateTime;

@AllArgsConstructor
@Setter
@Getter
@NoArgsConstructor
public class ErrorDetails {
    private String message;
    private LocalDateTime timestamp;
    private String description;
}
