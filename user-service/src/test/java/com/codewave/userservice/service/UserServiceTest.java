package com.codewave.userservice.service;

import com.codewave.userservice.dto.UserDto;
import com.codewave.userservice.entity.User;
import com.codewave.userservice.exception.ResourceNotFoundException;
import com.codewave.userservice.mapper.UserMapper;
import com.codewave.userservice.repository.UserRepository;
import com.codewave.userservice.service.Impl.UserServiceImpl;
import org.junit.jupiter.api.Disabled;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.core.userdetails.UsernameNotFoundException;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.when;


@Disabled
@ExtendWith(MockitoExtension.class)
public class UserServiceTest {

    @Mock
    private UserRepository userRepository;
    @Mock
    private UserMapper mapper;

    @InjectMocks
    private UserServiceImpl userService;

    @Test
    void shouldReturnUserWhenFound(){
        //1. think of it like a user is expecting his details from front end
        //by using his user id

        //create a test user dto (like a user details in database)
        User testUser = User.builder()
                .userId(1L)
                .lastName("Shankar")
                .firstName("Jaya Ram")
                .phoneNumber("258963147")
                .email("jayaram@gamil.com")
                .build();

        //test user dto
        UserDto testUserDto = UserDto.builder()
                .userId(1L)
                .firstName("Jaya Ram")
                .lastName("Shankar")
                .phoneNumber("258963147")
                .email("jayaram@gamil.com")
                .build();

        //UserDto dto = mapper.mapToDto(testUser);

        //when we call findById() method it will just return the above
        //test user instead of hitting the db, it's kind of condition
        when(userRepository.findById(1L)).thenReturn(Optional.of(testUser));

        //convert user entity to dot
        when(mapper.mapToDto(testUser)).thenReturn(testUserDto);

        //calling service method to get the result from db
        //here we are calling service method weather it is executing correctly
        //and returning expected result
        UserDto result = userService.getUserByUserId(1L);

        //check the user expected values against service method result (like from db)
        assertNotNull(result);
        assertEquals("Jaya Ram", result.getFirstName());
        assertEquals("jayaram@gamil.com", result.getEmail());
    }

    @Test
    void shouldThrowExceptionWhenUserNotFound(){
        Long userId = 99L;

        //mock repository to return empty (no user found)
        when(userRepository.findById(userId)).thenReturn(Optional.empty());

        // assert that the service throws the exception
        ResourceNotFoundException exception = assertThrows(ResourceNotFoundException.class, () -> userService.getUserByUserId(userId));

        assertEquals("Resource user not found for field userId of value 99", exception.getMessage());

    }
}
