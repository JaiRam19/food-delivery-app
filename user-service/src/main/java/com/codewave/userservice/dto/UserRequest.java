package com.codewave.userservice.dto;

import lombok.*;

@Getter
@Setter
@AllArgsConstructor
@NoArgsConstructor
@Builder
public class UserRequest {
    private UserDto userDetails;
    private PreferenceDto preferences;
}
